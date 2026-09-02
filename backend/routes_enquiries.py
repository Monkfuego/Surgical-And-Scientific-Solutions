"""
Enquiries API routes
"""
from flask import Blueprint, request
from models import Enquiry, db
from utils import success_response, error_response, token_required, admin_required, paginate

enquiries_bp = Blueprint('enquiries', __name__, url_prefix='/enquiries')

@enquiries_bp.route('', methods=['POST'])
def submit_enquiry():
    """Submit a new enquiry"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required = ['name', 'email', 'source']
        if not all(field in data for field in required):
            return error_response('Missing required fields', 400)
        
        enquiry = Enquiry(
            name=data['name'],
            email=data['email'],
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
