"""
Products API routes
"""
from flask import Blueprint, request
from models import Product, Category, db
from utils import success_response, error_response, paginate

products_bp = Blueprint('products', __name__, url_prefix='/products')

@products_bp.route('', methods=['GET'])
def get_products():
    """Get all products with filtering and pagination"""
    try:
        category = request.args.get('category')
        subcategory = request.args.get('subcategory')
        q = request.args.get('q')
        featured = request.args.get('featured', 'false').lower() == 'true'
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 20, type=int)
        
        query = Product.query
        
        if category:
            cat = Category.query.filter_by(slug=category).first()
            if cat:
                query = query.filter_by(category_id=cat.id)
        
        if subcategory:
            query = query.filter_by(subcategory=subcategory)
        
        if q:
            query = query.filter(Product.name.ilike(f'%{q}%') | 
                               Product.full_description.ilike(f'%{q}%'))
        
        if featured:
            query = query.filter_by(featured=True)
        
        result = paginate(query, page, limit)
        return success_response(result['items'], f"Retrieved {len(result['items'])} products")
        
    except Exception as e:
        return error_response(str(e), 500)

@products_bp.route('/<slug>', methods=['GET'])
def get_product_by_slug(slug):
    """Get a single product by slug"""
    try:
        product = Product.query.filter_by(slug=slug).first()
        if not product:
            return error_response('Product not found', 404)
        
        return success_response(product.to_dict())
    except Exception as e:
        return error_response(str(e), 500)

@products_bp.route('', methods=['POST'])
def create_product():
    """Create a new product (admin only)"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required = ['slug', 'name', 'category_id']
        if not all(field in data for field in required):
            return error_response('Missing required fields', 400)
        
        # Check if slug already exists
        if Product.query.filter_by(slug=data['slug']).first():
            return error_response('Product slug already exists', 400)
        
        product = Product(
            slug=data['slug'],
            name=data['name'],
            category_id=data['category_id'],
            subcategory=data.get('subcategory'),
            short_description=data.get('short_description'),
            full_description=data.get('full_description'),
            pack_size=data.get('pack_size'),
            unit=data.get('unit'),
            availability=data.get('availability', 'In Stock'),
            featured=data.get('featured', False),
            image=data.get('image'),
            specifications=data.get('specifications', [])
        )
        
        db.session.add(product)
        db.session.commit()
        
        return success_response(product.to_dict(), 'Product created successfully', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)
