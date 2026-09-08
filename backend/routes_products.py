"""
Products API routes
"""
from flask import Blueprint, request
from sqlalchemy.orm import selectinload
from sqlalchemy import func
from models import Product, Category, db
from cache_utils import cached_public_response
from utils import success_response, error_response, paginate, admin_required, invalidate_public_cache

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
        supplier = request.args.get('supplier')
        availability = request.args.get('availability')
        min_price = request.args.get('min_price', type=float)
        max_price = request.args.get('max_price', type=float)
        sort = request.args.get('sort', 'relevance')
        
        cache_key = f"products:{request.query_string.decode('utf-8')}"
        cached = cached_public_response(
            cache_key,
            lambda: _get_products_payload(category, subcategory, q, featured, page, limit, supplier, availability, min_price, max_price, sort),
            ttl_seconds=60,
        )
        return success_response(cached['data'], cached['message'], cache_seconds=60)
    except Exception as e:
        return error_response(str(e), 500)


def _get_products_payload(category, subcategory, q, featured, page, limit, supplier=None, availability=None, min_price=None, max_price=None, sort='relevance'):
    query = Product.query.options(
        selectinload(Product.category),
        selectinload(Product.supplier),
        selectinload(Product.images),
        selectinload(Product.pricing_tiers),
    ).filter_by(active=True)

    if category:
        cat = Category.query.filter_by(slug=category).first()
        if cat:
            query = query.filter_by(category_id=cat.id)

    if subcategory:
        query = query.filter_by(subcategory=subcategory)

    if q:
        query = query.filter(Product.name.ilike(f'%{q}%') |
                             Product.full_description.ilike(f'%{q}%'))
    if supplier:
        query = query.filter(Product.supplier_id == supplier)
    if availability:
        query = query.filter_by(availability=availability)
    if min_price is not None:
        query = query.filter(func.coalesce(Product.selling_price, Product.base_price) >= min_price)
    if max_price is not None:
        query = query.filter(func.coalesce(Product.selling_price, Product.base_price) <= max_price)
    if sort == 'price_asc':
        query = query.order_by(func.coalesce(Product.selling_price, Product.base_price).asc())
    elif sort == 'price_desc':
        query = query.order_by(func.coalesce(Product.selling_price, Product.base_price).desc())
    elif sort == 'name_asc':
        query = query.order_by(Product.name.asc())
    elif sort == 'name_desc':
        query = query.order_by(Product.name.desc())
    elif sort == 'newest':
        query = query.order_by(Product.created_at.desc())

    if featured:
        query = query.filter_by(featured=True)

    result = paginate(query, page, limit)
    return {
        'data': result['items'],
        'message': f"Retrieved {len(result['items'])} products",
    }

@products_bp.route('/<slug>', methods=['GET'])
def get_product_by_slug(slug):
    """Get a single product by slug"""
    try:
        payload = cached_public_response(
            f"product:{slug}",
            lambda: _get_product_payload(slug),
            ttl_seconds=120,
        )
        if payload is None:
            return error_response('Product not found', 404)
        return success_response(payload, cache_seconds=120)
    except Exception as e:
        return error_response(str(e), 500)


def _get_product_payload(slug):
    product = Product.query.options(
        selectinload(Product.category),
        selectinload(Product.supplier),
        selectinload(Product.images),
        selectinload(Product.pricing_tiers),
    ).filter_by(slug=slug, active=True).first()
    return product.to_dict() if product else None

@products_bp.route('', methods=['POST'])
@admin_required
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
            availability=data.get('availability', 'In Stock'),
            featured=data.get('featured', False),
            pricing_type=data.get('pricing_type', 'fixed'),
            base_price=data.get('base_price'),
            supplier_id=data.get('supplier_id'),
            stock_quantity=data.get('stock_quantity', 0),
            moq_enabled=data.get('moq_enabled', False),
            moq_quantity=data.get('moq_quantity', 1),
            attributes=data.get('attributes', []),
        )
        
        db.session.add(product)
        db.session.commit()
        invalidate_public_cache('products:', 'product:')
        
        return success_response(product.to_dict(), 'Product created successfully', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)
