"""
Enquiries API routes
"""
from datetime import datetime
from email import message_from_bytes
from email.utils import parseaddr
import imaplib
import os
import re
from flask import Blueprint, request, current_app
from flask_jwt_extended import get_jwt_identity
from models import Enquiry, EnquiryMessage, User, db
from utils import success_response, error_response, validate_email, admin_required, paginate
from mail_utils import (
    send_email,
    enquiry_acknowledgment_email,
    enquiry_notification_email,
    enquiry_reply_email,
)

DEFAULT_NOTIFICATION_RECIPIENTS = [
    'surgicalandscientificsolutions@gmail.com',
    'sghosebiswas123@gmail.com',
]
_last_mailbox_sync = None

enquiries_bp = Blueprint('enquiries', __name__, url_prefix='/enquiries')


def _notification_recipients():
    configured = os.getenv('ENQUIRY_NOTIFICATION_EMAILS', '')
    recipients = [
        email.strip().replace(
            'surgicalandscientificsolution@gmail.com',
            'surgicalandscientificsolutions@gmail.com',
        )
        for email in configured.split(',')
        if email.strip()
    ]
    return recipients or DEFAULT_NOTIFICATION_RECIPIENTS


def _inbound_reply_email():
    return os.getenv('INBOUND_REPLY_EMAIL') or os.getenv('MAIL_DEFAULT_SENDER') or os.getenv('MAIL_USERNAME')


def _email_body(message):
    if message.is_multipart():
        for part in message.walk():
            if part.get_content_type() == 'text/plain' and 'attachment' not in str(part.get('Content-Disposition', '')).lower():
                return part.get_payload(decode=True).decode(part.get_content_charset() or 'utf-8', errors='replace').strip()
    payload = message.get_payload(decode=True)
    return (payload or b'').decode(message.get_content_charset() or 'utf-8', errors='replace').strip()


def _clean_inbound_body(body):
    """Keep the new reply and remove quoted email history from it."""
    lines = str(body or '').replace('\r\n', '\n').replace('\r', '\n').split('\n')
    cut_at = len(lines)
    for index, line in enumerate(lines):
        if re.match(r'^\s*On .{1,240} wrote:\s*$', line, re.IGNORECASE):
            cut_at = index
            break
        if re.match(r'^\s*-{2,}\s*Original Message\s*-{2,}\s*$', line, re.IGNORECASE):
            cut_at = index
            break
        if line.lstrip().startswith('>'):
            cut_at = index
            break
    cleaned = '\n'.join(lines[:cut_at]).strip()
    return re.sub(r'\n{3,}', '\n\n', cleaned)


def _sync_mailbox():
    """Import customer replies from the configured Gmail/IMAP inbox."""
    global _last_mailbox_sync
    if os.getenv('MAIL_INBOX_SYNC', 'true').lower() != 'true':
        return 0
    now = datetime.utcnow()
    if _last_mailbox_sync and (now - _last_mailbox_sync).total_seconds() < 60:
        return 0
    username = os.getenv('MAIL_USERNAME')
    password = os.getenv('MAIL_PASSWORD')
    if not username or not password:
        return 0

    imported = 0
    mailbox = imaplib.IMAP4_SSL(
        os.getenv('MAIL_IMAP_SERVER', 'imap.gmail.com'),
        int(os.getenv('MAIL_IMAP_PORT', '993')),
        timeout=int(os.getenv('MAIL_IMAP_TIMEOUT', '5')),
    )
    try:
        mailbox.login(username, password)
        mailbox.select(os.getenv('MAIL_INBOX_FOLDER', 'INBOX'), readonly=True)
        status, result = mailbox.search(None, 'ALL')
        if status != 'OK':
            return
        for message_number in result[0].split()[-50:]:
            status, fetched = mailbox.fetch(message_number, '(RFC822)')
            if status != 'OK' or not fetched or not isinstance(fetched[0], tuple):
                continue
            parsed = message_from_bytes(fetched[0][1])
            external_id = (parsed.get('Message-ID') or '').strip() or None
            if external_id and EnquiryMessage.query.filter_by(external_message_id=external_id).first():
                continue
            sender_name, sender_email = parseaddr(parsed.get('From', ''))
            sender_email = sender_email.strip().lower()
            subject = parsed.get('Subject', '')
            body = _clean_inbound_body(_email_body(parsed))
            marker = '[enquiry '
            lowered = subject.lower()
            enquiry_id = ''
            if marker in lowered:
                enquiry_id = subject[lowered.index(marker) + len(marker):].split(']', 1)[0].strip()
            enquiry = Enquiry.query.get(enquiry_id) if enquiry_id else None
            if not enquiry or sender_email != enquiry.email or not body:
                continue
            db.session.add(EnquiryMessage(
                enquiry_id=enquiry.id,
                sender_type='customer',
                sender_name=sender_name or sender_email,
                sender_email=sender_email,
                body=body,
                external_message_id=external_id,
            ))
            enquiry.status = 'in_review'
            imported += 1
        db.session.commit()
        _last_mailbox_sync = now
        return imported
    finally:
        try:
            mailbox.logout()
        except imaplib.IMAP4.error:
            current_app.logger.warning('Could not close inbound mailbox connection')


@enquiries_bp.route('', methods=['POST'])
def submit_enquiry():
    """Submit a new enquiry"""
    try:
        data = request.get_json()

        # Validate required fields
        required = ['name', 'email', 'source']
        if not all(field in data for field in required):
            return error_response('Missing required fields', 400)
        if not validate_email(data['email']):
            return error_response('A valid email address is required', 400)

        enquiry = Enquiry(
            name=data['name'],
            email=data['email'].strip().lower(),
            phone=data.get('phone'),
            organization=data.get('organization'),
            product=data.get('product'),
            quantity=data.get('quantity'),
            message=data.get('message'),
            source=data.get('source'),  # contact or request-quote
            cart_items=[
                {
                    'name': str(item.get('name') or 'Product')[:255],
                    'product_id': str(item.get('productId') or ''),
                    'quantity': max(1, int(item.get('quantity') or 1)),
                    'image': str(item.get('image') or '')[:500],
                    'price': item.get('price'),
                }
                for item in (data.get('cart_items') or [])
                if isinstance(item, dict)
            ],
            status='submitted'
        )

        db.session.add(enquiry)
        db.session.commit()
        db.session.add(EnquiryMessage(
            enquiry_id=enquiry.id,
            sender_type='customer',
            sender_name=enquiry.name,
            sender_email=enquiry.email,
            body=enquiry.message or 'Enquiry submitted without a message.',
        ))
        db.session.commit()

        try:
            send_email(
                enquiry.email,
                f'[Enquiry {enquiry.id}] We received your enquiry - Surgical & Scientific Solutions',
                enquiry_acknowledgment_email(enquiry.name, enquiry.product, enquiry.id, enquiry.cart_items),
                f'Hello {enquiry.name}, thank you for your enquiry. Your reference is {enquiry.id}. Our team will get back to you shortly.',
                reply_to=_inbound_reply_email(),
            )
        except Exception:
            current_app.logger.exception('Enquiry acknowledgment email failed for %s', enquiry.email)

        try:
            send_email(
                _notification_recipients(),
                f'New enquiry from {enquiry.name}',
                enquiry_notification_email(enquiry),
                f'New enquiry from {enquiry.name} ({enquiry.email}). Open the admin panel to reply.',
                reply_to=enquiry.email,
            )
        except Exception:
            current_app.logger.exception('Enquiry notification email failed')

        return success_response(enquiry.to_dict(), 'Enquiry submitted successfully', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@enquiries_bp.route('', methods=['GET'])
@admin_required
def get_enquiries():
    """Get all enquiries (admin only)"""
    try:
        status = request.args.get('status')
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 20, type=int)
        
        query = Enquiry.query.order_by(Enquiry.created_at.desc())
        
        if status:
            query = query.filter_by(status=status)
        
        result = paginate(query, page, limit)
        return success_response(result)
    except Exception as e:
        return error_response(str(e), 500)


@enquiries_bp.route('/sync', methods=['POST'])
@admin_required
def sync_enquiries_mailbox():
    """Synchronize mailbox replies without blocking the enquiry list request."""
    try:
        imported = _sync_mailbox()
        return success_response({'imported': imported or 0}, 'Mailbox synchronized')
    except (imaplib.IMAP4.error, OSError) as error:
        current_app.logger.warning('Inbound mailbox sync failed: %s', error)
        return error_response('Mailbox synchronization failed', 503)

@enquiries_bp.route('/<enquiry_id>', methods=['GET'])
@admin_required
def get_enquiry(enquiry_id):
    """Get a single enquiry (admin only)"""
    try:
        enquiry = Enquiry.query.get(enquiry_id)
        if not enquiry:
            return error_response('Enquiry not found', 404)
        
        return success_response(enquiry.to_dict(include_messages=True))
    except Exception as e:
        return error_response(str(e), 500)

@enquiries_bp.route('/<enquiry_id>/status', methods=['PUT'])
@admin_required
def update_enquiry_status(enquiry_id):
    """Update enquiry status (admin only)"""
    try:
        enquiry = Enquiry.query.get(enquiry_id)
        if not enquiry:
            return error_response('Enquiry not found', 404)
        
        data = request.get_json()
        if not data.get('status'):
            return error_response('Status required', 400)
        
        enquiry.status = data['status']
        db.session.commit()

        return success_response(enquiry.to_dict(), 'Status updated successfully')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)


@enquiries_bp.route('/<enquiry_id>/reply', methods=['POST'])
@admin_required
def reply_to_enquiry(enquiry_id):
    """Reply to an enquiry by emailing the customer (admin only)"""
    try:
        enquiry = Enquiry.query.get(enquiry_id)
        if not enquiry:
            return error_response('Enquiry not found', 404)

        data = request.get_json() or {}
        message = str(data.get('message', '')).strip()
        if not message:
            return error_response('Reply message is required', 400)

        identity = get_jwt_identity()
        admin_id = identity.get('id') if isinstance(identity, dict) else identity
        admin = User.query.get(str(admin_id)) if admin_id else None
        admin_name = (admin.name or admin.email) if admin else 'Support Team'

        try:
            send_email(
                enquiry.email,
                f'[Enquiry {enquiry.id}] Response from Surgical & Scientific Solutions',
                enquiry_reply_email(enquiry, message, admin_name),
                f'Hello {enquiry.name},\n\n{message}\n\nBest regards,\n{admin_name}\nSurgical And Scientific Solutions',
                reply_to=_inbound_reply_email(),
            )
        except Exception:
            current_app.logger.exception('Enquiry reply email failed for enquiry %s', enquiry_id)
            return error_response('We could not send the reply email right now. Please try again shortly.', 503)

        enquiry.reply_message = message
        enquiry.replied_at = datetime.utcnow()
        enquiry.status = 'replied'
        db.session.add(EnquiryMessage(
            enquiry_id=enquiry.id,
            sender_type='admin',
            sender_name=admin_name,
            sender_email=admin.email if admin else None,
            body=message,
        ))
        db.session.commit()

        return success_response(enquiry.to_dict(include_messages=True), 'Reply sent to the customer')
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Unexpected enquiry reply failure for %s', enquiry_id)
        return error_response('The reply could not be recorded. Please try again.', 500)


@enquiries_bp.route('/inbound', methods=['POST'])
def receive_inbound_message():
    """Receive customer email replies from an inbound-mail provider webhook."""
    expected_secret = os.getenv('INBOUND_EMAIL_WEBHOOK_SECRET')
    provided_secret = request.headers.get('X-Inbound-Email-Secret') or request.args.get('secret')
    if not expected_secret or provided_secret != expected_secret:
        return error_response('Unauthorized', 401)

    data = request.get_json(silent=True) or {}
    subject = str(data.get('subject') or '')
    body = _clean_inbound_body(
        data.get('text') or data.get('body') or data.get('text_body') or ''
    )
    raw_sender = str(data.get('from_email') or data.get('from') or data.get('sender') or '').strip()
    parsed_name, parsed_email = parseaddr(raw_sender)
    sender_email = (parsed_email or raw_sender).strip().lower()
    sender_name = str(data.get('from_name') or parsed_name or sender_email).strip()
    external_id = str(data.get('message_id') or data.get('id') or '').strip() or None
    enquiry_id = str(data.get('enquiry_id') or '').strip()
    if not enquiry_id:
        marker = '[enquiry '
        lowered = subject.lower()
        if marker in lowered:
            enquiry_id = subject[lowered.index(marker) + len(marker):].split(']', 1)[0].strip()

    if not enquiry_id or not body or not validate_email(sender_email):
        return error_response('A valid enquiry_id, sender email, and message body are required', 400)
    enquiry = Enquiry.query.get(enquiry_id)
    if not enquiry:
        return error_response('Enquiry not found', 404)
    if sender_email != enquiry.email:
        return error_response('Sender does not match the enquiry customer', 403)
    if external_id and EnquiryMessage.query.filter_by(external_message_id=external_id).first():
        return success_response(enquiry.to_dict(include_messages=True), 'Message already recorded')

    db.session.add(EnquiryMessage(
        enquiry_id=enquiry.id,
        sender_type='customer',
        sender_name=sender_name,
        sender_email=sender_email,
        body=body,
        external_message_id=external_id,
    ))
    enquiry.status = 'in_review'
    db.session.commit()
    return success_response(enquiry.to_dict(include_messages=True), 'Customer reply recorded')
