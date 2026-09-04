"""
Enquiries API routes
"""
from datetime import datetime
import os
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
    'surgicalandscientificsolution@gmail.com',
    'sghosebiswas123@gmail.com',
]

enquiries_bp = Blueprint('enquiries', __name__, url_prefix='/enquiries')


def _notification_recipients():
    configured = os.getenv('ENQUIRY_NOTIFICATION_EMAILS', '')
    recipients = [email.strip() for email in configured.split(',') if email.strip()]
    return recipients or DEFAULT_NOTIFICATION_RECIPIENTS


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
                enquiry_acknowledgment_email(enquiry.name, enquiry.product, enquiry.id),
                f'Hello {enquiry.name}, thank you for your enquiry. Your reference is {enquiry.id}. Our team will get back to you shortly.',
                reply_to=os.getenv('INBOUND_REPLY_EMAIL', os.getenv('MAIL_DEFAULT_SENDER')),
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

@enquiries_bp.route('/<enquiry_id>', methods=['GET'])
@admin_required
def get_enquiry(enquiry_id):
    """Get a single enquiry (admin only)"""
    try:
        enquiry = Enquiry.query.get(enquiry_id)
        if not enquiry:
            return error_response('Enquiry not found', 404)
        
        return success_response(enquiry.to_dict())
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

        admin = User.query.get(get_jwt_identity())
        admin_name = (admin.name or admin.email) if admin else 'Support Team'

        try:
            send_email(
                enquiry.email,
                f'[Enquiry {enquiry.id}] Response from Surgical & Scientific Solutions',
                enquiry_reply_email(enquiry, message, admin_name),
                f'Hello {enquiry.name},\n\n{message}\n\nBest regards,\n{admin_name}\nSurgical And Scientific Solutions',
                reply_to=os.getenv('INBOUND_REPLY_EMAIL', os.getenv('MAIL_DEFAULT_SENDER')),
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

        return success_response(enquiry.to_dict(), 'Reply sent to the customer')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)


@enquiries_bp.route('/inbound', methods=['POST'])
def receive_inbound_message():
    """Receive customer email replies from an inbound-mail provider webhook."""
    expected_secret = os.getenv('INBOUND_EMAIL_WEBHOOK_SECRET')
    provided_secret = request.headers.get('X-Inbound-Email-Secret') or request.args.get('secret')
    if not expected_secret or provided_secret != expected_secret:
        return error_response('Unauthorized', 401)

    data = request.get_json(silent=True) or {}
    subject = str(data.get('subject') or '')
    body = str(data.get('text') or data.get('body') or '').strip()
    sender_email = str(data.get('from_email') or data.get('from') or '').strip().lower()
    sender_name = str(data.get('from_name') or sender_email).strip()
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
        return success_response(enquiry.to_dict(), 'Message already recorded')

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
    return success_response(enquiry.to_dict(), 'Customer reply recorded')
