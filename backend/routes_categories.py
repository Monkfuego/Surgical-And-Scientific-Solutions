"""
Categories API routes
"""
from flask import Blueprint, request
from sqlalchemy.orm import selectinload
from models import Category, Product, db
from cache_utils import cached_public_response
from utils import success_response, error_response, admin_required, invalidate_public_cache

categories_bp = Blueprint('categories', __name__, url_prefix='/categories')

@categories_bp.route('', methods=['GET'])
def get_categories():
    """Get all categories"""
    try:
        data = cached_public_response(
            'categories:all',
            lambda: [
                cat.to_dict(include_products=True)
                for cat in Category.query.options(selectinload(Category.products)).order_by(Category.name).all()
            ],
            ttl_seconds=300,
        )
        return success_response(data, cache_seconds=300)
    except Exception as e:
        return error_response(str(e), 500)

@categories_bp.route('/<slug>', methods=['GET'])
def get_category_by_slug(slug):
    """Get a single category by slug with its products"""
    try:
        category = Category.query.options(
            selectinload(Category.products).selectinload(Product.images),
            selectinload(Category.products).selectinload(Product.pricing_tiers),
        ).filter_by(slug=slug).first()
        if not category:
            return error_response('Category not found', 404)
        
        data = category.to_dict(include_products=True)
        data['products'] = [p.to_dict() for p in category.products]
        
        return success_response(data)
    except Exception as e:
        return error_response(str(e), 500)

@categories_bp.route('', methods=['POST'])
@admin_required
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
        invalidate_public_cache('categories:')
        
        return success_response(category.to_dict(), 'Category created successfully', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@categories_bp.route('/<category_id>', methods=['PUT'])
@admin_required
def update_category(category_id):
    try:
        category = Category.query.get(category_id)
        if not category:
            return error_response('Category not found', 404)
        data = request.get_json() or {}
        if data.get('slug') and data['slug'] != category.slug and Category.query.filter_by(slug=data['slug']).first():
            return error_response('Category slug already exists', 400)
        for field in ('name', 'slug', 'description', 'icon'):
            if field in data:
                setattr(category, field, data[field])
        db.session.commit()
        invalidate_public_cache('categories:')
        return success_response(category.to_dict(), 'Category updated successfully')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@categories_bp.route('/<category_id>', methods=['DELETE'])
@admin_required
def delete_category(category_id):
    try:
        category = Category.query.get(category_id)
        if not category:
            return error_response('Category not found', 404)
        if Product.query.filter_by(category_id=category_id).first():
            return error_response('Category contains products and cannot be deleted', 409)
        db.session.delete(category)
        db.session.commit()
        invalidate_public_cache('categories:')
        return success_response({'deleted': True}, 'Category deleted successfully')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)
