"""
Admin Products API routes - Enhanced with tiered pricing, custom attributes, images
"""
import os
import uuid
from urllib.parse import unquote, urlparse
from flask import Blueprint, request
from werkzeug.utils import secure_filename
import cloudinary
import cloudinary.uploader

cloudinary_url = os.getenv('CLOUDINARY_URL')
if cloudinary_url:
    parsed_cloudinary_url = urlparse(cloudinary_url)
    cloudinary.config(
        cloud_name=parsed_cloudinary_url.hostname,
        api_key=parsed_cloudinary_url.username,
        api_secret=unquote(parsed_cloudinary_url.password or ''),
        secure=True,
    )
from models import Product, ProductImage, PricingTier, Category, Supplier, db
from utils import success_response, error_response, admin_required, paginate, invalidate_public_cache

admin_products_bp = Blueprint('admin_products', __name__, url_prefix='/admin/products')

# Configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
ALLOWED_EXTENSIONS = {'jpg', 'jpeg', 'png', 'gif', 'webp'}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def save_upload_file(file):
    """Save uploaded file and return path"""
    if not file or file.filename == '':
        return None
    
    if not allowed_file(file.filename):
        return None
    
    file.stream.seek(0, os.SEEK_END)
    file_size = file.stream.tell()
    file.stream.seek(0)
    if file_size > MAX_FILE_SIZE:
        return None
    
    result = cloudinary.uploader.upload(
        file.stream,
        folder='sss/products',
        resource_type='image',
        transformation=[{'width': 1200, 'height': 900, 'crop': 'fill', 'gravity': 'auto'}],
    )
    return result['secure_url']

def _normalise_prices(data):
    """Keep legacy base_price working while exposing MRP and SSS selling price."""
    mrp = data.get('mrp_price')
    selling = data.get('selling_price')
    legacy = data.get('base_price')
    mrp = float(mrp) if mrp not in (None, '') else (float(legacy) if legacy not in (None, '') else None)
    selling = float(selling) if selling not in (None, '') else (float(legacy) if legacy not in (None, '') else None)
    if mrp is not None and selling is not None and selling > mrp:
        raise ValueError('SSS price cannot be higher than MRP')
    return mrp, selling

def _normalise_variants(variants):
    if variants is None:
        return []
    if not isinstance(variants, list):
        raise ValueError('Variants must be provided as a list')
    normalized = []
    seen_skus = set()
    for index, variant in enumerate(variants or [], start=1):
        if not isinstance(variant, dict):
            raise ValueError(f'Variant {index} must be an object')
        raw_attributes = variant.get('attributes') or {}
        if not isinstance(raw_attributes, dict):
            raise ValueError(f'Variant {index}: attributes must be an object')
        attributes = {
            str(key).strip(): str(value).strip()
            for key, value in raw_attributes.items()
            if str(key).strip() and str(value).strip()
        }
        sku = str(variant.get('sku') or '').strip()
        if sku and sku.lower() in seen_skus:
            raise ValueError(f'Duplicate variant SKU: {sku}')
        if sku:
            seen_skus.add(sku.lower())
        mrp = variant.get('mrp_price', variant.get('mrp'))
        selling = variant.get('selling_price', variant.get('price'))
        try:
            mrp = float(mrp) if mrp not in (None, '') else None
            selling = float(selling) if selling not in (None, '') else None
            stock = max(0, int(variant.get('stock') or 0))
        except (TypeError, ValueError) as error:
            raise ValueError(f'Variant {index}: price and stock must be valid numbers') from error
        if mrp is not None and selling is not None and selling > mrp:
            raise ValueError(f'Variant {index}: SSS price cannot be higher than MRP')
        normalized.append({
            **variant,
            'sku': sku,
            'attributes': attributes,
            'mrp_price': mrp,
            'selling_price': selling,
            'price': selling,
            'stock': stock,
        })
    return normalized

@admin_products_bp.route('', methods=['GET'])
@admin_required
def get_products():
    """Get all products with filtering and pagination"""
    try:
        category = request.args.get('category')
        subcategory = request.args.get('subcategory')
        supplier = request.args.get('supplier')  # Filter by brand/supplier
        search = request.args.get('q', '').strip()
        availability = request.args.get('availability')
        featured = request.args.get('featured', '').lower() == 'true'
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 20, type=int)
        
        query = Product.query.filter_by(active=True).order_by(Product.created_at.desc())
        
        if category:
            cat = Category.query.filter_by(slug=category).first()
            if cat:
                query = query.filter_by(category_id=cat.id)
        
        if subcategory:
            query = query.filter_by(subcategory=subcategory)
        
        if supplier:
            query = query.filter(Product.supplier.has(Supplier.id == supplier))
        
        if search:
            query = query.filter(
                Product.name.ilike(f'%{search}%') | 
                Product.full_description.ilike(f'%{search}%')
            )
        
        if availability:
            query = query.filter_by(availability=availability)
        
        if featured:
            query = query.filter_by(featured=True)
        
        result = paginate(query, page, limit)
        return success_response(result)
        
    except Exception as e:
        return error_response(str(e), 500)

@admin_products_bp.route('/<product_id>', methods=['GET'])
@admin_required
def get_product(product_id):
    """Get a single product with all details"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return error_response('Product not found', 404)
        
        return success_response(product.to_dict())
    except Exception as e:
        return error_response(str(e), 500)

@admin_products_bp.route('', methods=['POST'])
@admin_required
def create_product():
    """Create a new product"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required = ['name', 'slug', 'category_id']
        if not all(field in data for field in required):
            return error_response('Missing required fields: name, slug, category_id', 400)
        
        # Check if slug already exists
        if Product.query.filter_by(slug=data['slug']).first():
            return error_response('Product slug already exists', 400)
        
        # Validate category exists
        if not Category.query.get(data['category_id']):
            return error_response('Category not found', 404)
        
        # Validate supplier if provided
        if data.get('supplier_id') and not Supplier.query.get(data['supplier_id']):
            return error_response('Supplier not found', 404)
        
        mrp_price, selling_price = _normalise_prices(data)
        variants = _normalise_variants(data.get('variants', []))
        if data.get('has_variants') and not variants:
            raise ValueError('Add at least one variant or turn off product variants')

        # Create product
        product = Product(
            name=data['name'],
            slug=data['slug'],
            category_id=data['category_id'],
            supplier_id=data.get('supplier_id'),
            subcategory=data.get('subcategory'),
            supplier_sku=data.get('supplier_sku'),
            short_description=data.get('short_description'),
            full_description=data.get('full_description'),
            pricing_type=data.get('pricing_type', 'fixed'),
            base_price=selling_price,
            mrp_price=mrp_price,
            selling_price=selling_price,
            moq_enabled=data.get('moq_enabled', False),
            moq_quantity=data.get('moq_quantity', 1),
            stock_quantity=data.get('stock_quantity', 0),
            availability=data.get('availability', 'In Stock'),
            featured=data.get('featured', False),
            active=data.get('active', True),
            attributes=data.get('attributes', [])
            ,has_variants=data.get('has_variants', False)
            ,variant_attributes=data.get('variant_attributes', [])
            ,variants=variants
        )
        
        db.session.add(product)
        db.session.flush()  # Flush to get product ID
        
        # Add pricing tiers if pricing_type is 'tiered'
        if product.pricing_type == 'tiered' and data.get('pricing_tiers'):
            for tier in data['pricing_tiers']:
                pricing_tier = PricingTier(
                    product_id=product.id,
                    min_qty=tier['min_qty'],
                    max_qty=tier.get('max_qty'),
                    price=tier['price']
                )
                db.session.add(pricing_tier)
        
        db.session.commit()
        invalidate_public_cache('products:', 'product:')
        
        return success_response(product.to_dict(), 'Product created successfully', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@admin_products_bp.route('/<product_id>', methods=['PUT'])
@admin_required
def update_product(product_id):
    """Update a product"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return error_response('Product not found', 404)
        
        data = request.get_json()
        
        # Update basic fields
        product.name = data.get('name', product.name)
        product.slug = data.get('slug', product.slug)
        product.category_id = data.get('category_id', product.category_id)
        product.supplier_id = data.get('supplier_id', product.supplier_id)
        product.subcategory = data.get('subcategory', product.subcategory)
        product.supplier_sku = data.get('supplier_sku', product.supplier_sku)
        product.short_description = data.get('short_description', product.short_description)
        product.full_description = data.get('full_description', product.full_description)
        
        # Pricing
        product.pricing_type = data.get('pricing_type', product.pricing_type)
        mrp_price, selling_price = _normalise_prices({
            'mrp_price': data.get('mrp_price', product.mrp_price),
            'selling_price': data.get('selling_price', product.selling_price),
            'base_price': data.get('base_price', product.base_price),
        })
        variants = _normalise_variants(data.get('variants', product.variants or []))
        if data.get('has_variants', product.has_variants) and not variants:
            raise ValueError('Add at least one variant or turn off product variants')
        product.base_price = selling_price
        product.mrp_price = mrp_price
        product.selling_price = selling_price
        
        # MOQ
        product.moq_enabled = data.get('moq_enabled', product.moq_enabled)
        product.moq_quantity = data.get('moq_quantity', product.moq_quantity)
        
        # Stock & Status
        product.stock_quantity = data.get('stock_quantity', product.stock_quantity)
        product.availability = data.get('availability', product.availability)
        product.featured = data.get('featured', product.featured)
        product.active = data.get('active', product.active)
        
        # Attributes
        product.attributes = data.get('attributes', product.attributes)
        product.has_variants = data.get('has_variants', product.has_variants)
        product.variant_attributes = data.get('variant_attributes', product.variant_attributes)
        product.variants = variants
        
        # Update pricing tiers if pricing_type is 'tiered'
        if product.pricing_type == 'tiered' and data.get('pricing_tiers'):
            # Clear existing tiers
            PricingTier.query.filter_by(product_id=product.id).delete()
            
            # Add new tiers
            for tier in data['pricing_tiers']:
                pricing_tier = PricingTier(
                    product_id=product.id,
                    min_qty=tier['min_qty'],
                    max_qty=tier.get('max_qty'),
                    price=tier['price']
                )
                db.session.add(pricing_tier)
        
        db.session.commit()
        invalidate_public_cache('products:', 'product:')
        
        return success_response(product.to_dict(), 'Product updated successfully')
    except (TypeError, ValueError) as error:
        db.session.rollback()
        return error_response(str(error), 400)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@admin_products_bp.route('/<product_id>', methods=['DELETE'])
@admin_required
def delete_product(product_id):
    """Delete a product"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return error_response('Product not found', 404)
        
        db.session.delete(product)
        db.session.commit()
        invalidate_public_cache('products:', 'product:')
        
        return success_response({}, 'Product deleted successfully')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@admin_products_bp.route('/<product_id>/images', methods=['POST'])
@admin_required
def upload_product_images(product_id):
    """Upload multiple images for a product"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return error_response('Product not found', 404)
        
        files = [file for file in request.files.getlist('images') if file and file.filename]
        if not files:
            return error_response('No images provided', 400)

        existing_count = ProductImage.query.filter_by(product_id=product_id).count()
        if existing_count + len(files) > 6:
            return error_response('A product can have a maximum of 6 images', 400)
        
        uploaded_images = []
        next_order = db.session.query(db.func.max(ProductImage.order)).filter_by(product_id=product_id).scalar() or 0
        
        for file in files:
            image_url = save_upload_file(file)
            if not image_url:
                return error_response(
                    f'Invalid image "{secure_filename(file.filename)}". Use JPG, PNG, or WebP under 5MB.',
                    400
                )
            
            product_image = ProductImage(
                product_id=product_id,
                image_url=image_url,
                order=next_order + 1,
                alt_text=request.form.get('alt_text', '')
            )
            db.session.add(product_image)
            uploaded_images.append(product_image)
            next_order += 1
        
        db.session.commit()
        invalidate_public_cache('products:', 'product:')
        
        return success_response(
            [img.to_dict() for img in uploaded_images],
            f'{len(uploaded_images)} images uploaded successfully',
            201
        )
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@admin_products_bp.route('/<product_id>/images/<image_id>', methods=['DELETE'])
@admin_required
def delete_product_image(product_id, image_id):
    """Delete a product image"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return error_response('Product not found', 404)
        
        image = ProductImage.query.filter_by(id=image_id, product_id=product_id).first()
        if not image:
            return error_response('Image not found', 404)
        
        db.session.delete(image)
        db.session.commit()
        invalidate_public_cache('products:', 'product:')
        
        return success_response({}, 'Image deleted successfully')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)
