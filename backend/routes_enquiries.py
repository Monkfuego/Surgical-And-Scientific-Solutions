"""
Enquiries API routes
"""
from datetime import datetime
import os
from flask import Blueprint, request, current_app
from flask_jwt_extended import get_jwt_identity
from models import Enquiry, User, db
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

        try:
            send_email(
                enquiry.email,
                'We received your enquiry - Surgical & Scientific Solutions',
                enquiry_acknowledgment_email(enquiry.name, enquiry.product),
                f'Hello {enquiry.name}, thank you for your enquiry. Our team will get back to you shortly.',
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
        admin_name = (admin.full_name or admin.email) if admin else 'Support Team'

        try:
            send_email(
                enquiry.email,
                f'Re: Your enquiry - Surgical & Scientific Solutions',
                enquiry_reply_email(enquiry, message, admin_name),
                f'Hello {enquiry.name},\n\n{message}\n\nBest regards,\n{admin_name}\nSurgical And Scientific Solutions',
            )
        except Exception:
            current_app.logger.exception('Enquiry reply email failed for enquiry %s', enquiry_id)
            return error_response('We could not send the reply email right now. Please try again shortly.', 503)

        enquiry.reply_message = message
        enquiry.replied_at = datetime.utcnow()
        enquiry.status = 'replied'
        db.session.commit()

        return success_response(enquiry.to_dict(), 'Reply sent to the customer')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)
