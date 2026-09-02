"""
Categories API routes
"""
from flask import Blueprint, request
from models import Category, Product, db
from utils import success_response, error_response

categories_bp = Blueprint('categories', __name__, url_prefix='/categories')

@categories_bp.route('', methods=['GET'])
def get_categories():
    """Get all categories"""
    try:
        categories = Category.query.all()
        data = [cat.to_dict(include_products=True) for cat in categories]
        return success_response(data)
    except Exception as e:
        return error_response(str(e), 500)

@categories_bp.route('/<slug>', methods=['GET'])
def get_category_by_slug(slug):
    """Get a single category by slug with its products"""
    try:
        category = Category.query.filter_by(slug=slug).first()
        if not category:
            return error_response('Category not found', 404)
        
        data = category.to_dict(include_products=True)
        data['products'] = [p.to_dict() for p in category.products]
        
        return success_response(data)
    except Exception as e:
        return error_response(str(e), 500)

@categories_bp.route('', methods=['POST'])
def create_category():
    """Create a new category (admin only)"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required = ['slug', 'name']
        if not all(field in data for field in required):
            return error_response('Missing required fields', 400)
        
        # Check if slug already exists
        if Category.query.filter_by(slug=data['slug']).first():
            return error_response('Category slug already exists', 400)
        
        category = Category(
            slug=data['slug'],
            name=data['name'],
            description=data.get('description'),
            icon=data.get('icon')
        )
        
        db.session.add(category)
        db.session.commit()
        
        return success_response(category.to_dict(), 'Category created successfully', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)
