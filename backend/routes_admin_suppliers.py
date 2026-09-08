"""
Suppliers/Brands API routes - Admin only
"""
import os
from urllib.parse import unquote, urlparse
from flask import Blueprint, request
import cloudinary
import cloudinary.uploader
from cloudinary.exceptions import Error as CloudinaryError
from sqlalchemy.exc import SQLAlchemyError
from models import Supplier, db
from utils import success_response, error_response, admin_required, paginate

suppliers_bp = Blueprint('admin_suppliers', __name__, url_prefix='/admin/suppliers')

cloudinary_url = os.getenv('CLOUDINARY_URL')
if cloudinary_url:
    parsed_cloudinary = urlparse(cloudinary_url)
    cloudinary.config(
        cloud_name=parsed_cloudinary.hostname,
        api_key=parsed_cloudinary.username,
        api_secret=unquote(parsed_cloudinary.password or ''),
        secure=True,
    )

@suppliers_bp.route('', methods=['GET'])
@admin_required
def get_suppliers():
    """Get all suppliers with pagination"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 20, type=int)
        search = request.args.get('q', '').strip()
        
        query = Supplier.query.order_by(Supplier.name)
        
        if search:
            query = query.filter(
                Supplier.name.ilike(f'%{search}%') | 
                Supplier.company.ilike(f'%{search}%')
            )
        
        result = paginate(query, page, limit)
        return success_response(result)
    except Exception as e:
        return error_response(str(e), 500)

@suppliers_bp.route('/<supplier_id>', methods=['GET'])
@admin_required
def get_supplier(supplier_id):
    """Get a single supplier"""
    try:
        supplier = Supplier.query.get(supplier_id)
        if not supplier:
            return error_response('Supplier not found', 404)
        
        return success_response(supplier.to_dict())
    except Exception as e:
        return error_response(str(e), 500)

@suppliers_bp.route('', methods=['POST'])
@admin_required
def create_supplier():
    """Create a new supplier"""
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('name') or not data.get('company'):
            return error_response('Name and company are required', 400)
        
        # Check if supplier already exists (by name & company)
        existing = Supplier.query.filter_by(
            name=data['name'], 
            company=data['company']
        ).first()
        
        if existing:
            return error_response('Supplier already exists', 400)
        
        supplier = Supplier(
            name=data['name'],
            company=data['company'],
            email=data.get('email'),
            phone=data.get('phone'),
            address=data.get('address'),
            tax_id=data.get('tax_id'),
            payment_terms=data.get('payment_terms'),
            logo_url=data.get('logo_url'),
        )
        
        db.session.add(supplier)
        db.session.commit()
        
        return success_response(supplier.to_dict(), 'Supplier created successfully', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@suppliers_bp.route('/<supplier_id>', methods=['PUT'])
@admin_required
def update_supplier(supplier_id):
    """Update a supplier"""
    try:
        supplier = Supplier.query.get(supplier_id)
        if not supplier:
            return error_response('Supplier not found', 404)
        
        data = request.get_json()
        
        supplier.name = data.get('name', supplier.name)
        supplier.company = data.get('company', supplier.company)
        supplier.email = data.get('email', supplier.email)
        supplier.phone = data.get('phone', supplier.phone)
        supplier.address = data.get('address', supplier.address)
        supplier.tax_id = data.get('tax_id', supplier.tax_id)
        supplier.payment_terms = data.get('payment_terms', supplier.payment_terms)
        supplier.logo_url = data.get('logo_url', supplier.logo_url)
        
        db.session.commit()
        
        return success_response(supplier.to_dict(), 'Supplier updated successfully')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@suppliers_bp.route('/<supplier_id>/logo', methods=['POST'])
@admin_required
def upload_supplier_logo(supplier_id):
    """Upload an optional supplier/brand logo to Cloudinary."""
    supplier = Supplier.query.get(supplier_id)
    if not supplier:
        return error_response('Supplier not found', 404)
    logo = request.files.get('logo')
    if not logo or not logo.filename:
        return error_response('No logo provided', 400)
    if not cloudinary_url:
        return error_response('Cloudinary storage is not configured', 503)
    if not logo.mimetype or not logo.mimetype.startswith('image/'):
        return error_response('Supplier logo must be an image', 400)
    logo.stream.seek(0, os.SEEK_END)
    logo_size = logo.stream.tell()
    logo.stream.seek(0)
    if logo_size > 5 * 1024 * 1024:
        return error_response('Supplier logo must be 5 MB or smaller', 400)
    try:
        result = cloudinary.uploader.upload(
            logo.stream,
            folder='sss/suppliers',
            public_id=f'logo-{supplier.id}',
            resource_type='image',
            overwrite=True,
            invalidate=True,
            transformation=[{'width': 600, 'height': 300, 'crop': 'limit'}],
        )
        supplier.logo_url = result['secure_url']
        db.session.commit()
        return success_response(supplier.to_dict(), 'Supplier logo uploaded successfully')
    except (CloudinaryError, SQLAlchemyError, KeyError) as error:
        db.session.rollback()
        return error_response(str(error), 502)

@suppliers_bp.route('/<supplier_id>', methods=['DELETE'])
@admin_required
def delete_supplier(supplier_id):
    """Delete a supplier"""
    try:
        supplier = Supplier.query.get(supplier_id)
        if not supplier:
            return error_response('Supplier not found', 404)
        
        # Check if supplier has products
        if supplier.products:
            return error_response(f'Cannot delete supplier with {len(supplier.products)} products', 400)
        
        db.session.delete(supplier)
        db.session.commit()
        
        return success_response({}, 'Supplier deleted successfully')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)
