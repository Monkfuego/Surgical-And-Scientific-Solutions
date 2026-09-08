"""
Database Models
"""
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import uuid

db = SQLAlchemy()

class User(db.Model):
    """User model"""
    __tablename__ = 'users'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(20))
    organization = db.Column(db.String(255))
    password_hash = db.Column(db.String(255))
    role = db.Column(db.String(20), default='customer')  # customer, admin
    is_active = db.Column(db.Boolean, default=True)
    email_verified = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'organization': self.organization,
            'role': self.role,
            'email_verified': self.email_verified,
            'created_at': self.created_at.isoformat()
        }

class EmailVerification(db.Model):
    """One-time email verification code for new accounts."""
    __tablename__ = 'email_verifications'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False, index=True)
    code_hash = db.Column(db.String(128), nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    attempts = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Category(db.Model):
    """Product Category model"""
    __tablename__ = 'categories'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    slug = db.Column(db.String(100), unique=True, nullable=False, index=True)
    name = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text)
    icon = db.Column(db.String(50))
    
    # Relationships
    products = db.relationship('Product', backref='category', lazy=True, cascade='all, delete-orphan')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self, include_products=False):
        data = {
            'id': self.id,
            'slug': self.slug,
            'name': self.name,
            'description': self.description,
            'icon': self.icon,
        }
        if include_products:
            data['products'] = [p.id for p in self.products]
        return data

class SiteSetting(db.Model):
    """Small key/value store for admin-managed public site settings."""
    __tablename__ = 'site_settings'

    key = db.Column(db.String(100), primary_key=True)
    value = db.Column(db.Text)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Supplier(db.Model):
    """Supplier/Brand model"""
    __tablename__ = 'suppliers'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(255), nullable=False, index=True)
    company = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(120))
    phone = db.Column(db.String(20))
    address = db.Column(db.Text)
    tax_id = db.Column(db.String(100))
    payment_terms = db.Column(db.String(255))
    logo_url = db.Column(db.String(500))
    
    # Relationships
    products = db.relationship('Product', backref='supplier', lazy=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'company': self.company,
            'email': self.email,
            'phone': self.phone,
            'address': self.address,
            'tax_id': self.tax_id,
            'payment_terms': self.payment_terms,
            'logo_url': self.logo_url,
            'created_at': self.created_at.isoformat()
        }

class Product(db.Model):
    """Product model - Enhanced with flexible pricing and attributes"""
    __tablename__ = 'products'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    slug = db.Column(db.String(150), unique=True, nullable=False, index=True)
    name = db.Column(db.String(255), nullable=False, index=True)
    category_id = db.Column(db.String(36), db.ForeignKey('categories.id'), nullable=False)
    supplier_id = db.Column(db.String(36), db.ForeignKey('suppliers.id'))
    subcategory = db.Column(db.String(100), index=True)
    supplier_sku = db.Column(db.String(100))
    
    # Descriptions
    short_description = db.Column(db.String(500))
    full_description = db.Column(db.Text)
    
    # Pricing - Flexible
    pricing_type = db.Column(db.String(20), default='fixed')  # fixed or tiered
    base_price = db.Column(db.Float)  # Used when pricing_type = 'fixed'
    mrp_price = db.Column(db.Float)
    selling_price = db.Column(db.Float)
    
    # MOQ
    moq_enabled = db.Column(db.Boolean, default=False)
    moq_quantity = db.Column(db.Integer, default=1)
    
    # Stock & Status
    stock_quantity = db.Column(db.Integer, default=0)
    availability = db.Column(db.String(50), default='In Stock', index=True)
    featured = db.Column(db.Boolean, default=False, index=True)
    active = db.Column(db.Boolean, default=True)
    
    # Flexible attributes (JSON for custom fields)
    # Format: [{"name": "Warranty", "value": "2 years"}, {"name": "Material", "value": "Cotton"}]
    attributes = db.Column(db.JSON, default=[])
    has_variants = db.Column(db.Boolean, default=False, nullable=False)
    variant_attributes = db.Column(db.JSON, default=[])
    variants = db.Column(db.JSON, default=[])
    
    # Relationships
    images = db.relationship('ProductImage', backref='product', lazy=True, cascade='all, delete-orphan')
    pricing_tiers = db.relationship('PricingTier', backref='product', lazy=True, cascade='all, delete-orphan')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self, include_images=True, include_tiers=True):
        data = {
            'id': self.id,
            'slug': self.slug,
            'name': self.name,
            'category': self.category.slug if self.category else None,
            'category_name': self.category.name if self.category else None,
            'subcategory': self.subcategory,
            'supplier': self.supplier.to_dict() if self.supplier else None,
            'supplier_sku': self.supplier_sku,
            'short_description': self.short_description,
            'full_description': self.full_description,
            'pricing_type': self.pricing_type,
            'base_price': self.base_price,
            'mrp_price': self.mrp_price if self.mrp_price is not None else self.base_price,
            'selling_price': self.selling_price if self.selling_price is not None else self.base_price,
            'moq_enabled': self.moq_enabled,
            'moq_quantity': self.moq_quantity,
            'stock_quantity': self.stock_quantity,
            'availability': self.availability,
            'featured': self.featured,
            'active': self.active,
            'attributes': self.attributes,
            'has_variants': self.has_variants,
            'variant_attributes': self.variant_attributes or [],
            'variants': self.variants or [],
            'created_at': self.created_at.isoformat()
        }
        
        if include_images:
            data['images'] = [img.to_dict() for img in sorted(self.images, key=lambda x: x.order)]
        
        if include_tiers and self.pricing_type == 'tiered':
            data['pricing_tiers'] = [tier.to_dict() for tier in sorted(self.pricing_tiers, key=lambda x: x.min_qty)]
        
        return data

class ProductImage(db.Model):
    """Product Images model"""
    __tablename__ = 'product_images'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    product_id = db.Column(db.String(36), db.ForeignKey('products.id'), nullable=False)
    image_url = db.Column(db.String(500), nullable=False)
    order = db.Column(db.Integer, default=0)
    alt_text = db.Column(db.String(255))
    
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'image_url': self.image_url,
            'order': self.order,
            'alt_text': self.alt_text
        }

class PricingTier(db.Model):
    """Pricing Tier model for tiered pricing"""
    __tablename__ = 'pricing_tiers'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    product_id = db.Column(db.String(36), db.ForeignKey('products.id'), nullable=False)
    min_qty = db.Column(db.Integer, nullable=False)
    max_qty = db.Column(db.Integer)  # None = unlimited
    price = db.Column(db.Float, nullable=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'min_qty': self.min_qty,
            'max_qty': self.max_qty,
            'price': self.price
        }

class Enquiry(db.Model):
    """Enquiry/Contact form submission model"""
    __tablename__ = 'enquiries'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), nullable=False, index=True)
    phone = db.Column(db.String(20))
    organization = db.Column(db.String(255))
    product = db.Column(db.String(255))
    quantity = db.Column(db.String(50))
    message = db.Column(db.Text)
    source = db.Column(db.String(50))  # contact, request-quote
    status = db.Column(db.String(50), default='submitted', index=True)  # submitted, in_review, replied, closed
    reply_message = db.Column(db.Text)
    replied_at = db.Column(db.DateTime)
    cart_items = db.Column(db.JSON, default=list)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    messages = db.relationship(
        'EnquiryMessage',
        backref='enquiry',
        lazy=True,
        cascade='all, delete-orphan',
        order_by='EnquiryMessage.created_at',
    )
    
    def to_dict(self, include_messages=False):
        data = {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'organization': self.organization,
            'product': self.product,
            'quantity': self.quantity,
            'message': self.message,
            'source': self.source,
            'status': self.status,
            'reply_message': self.reply_message,
            'replied_at': self.replied_at.isoformat() if self.replied_at else None,
            'cart_items': self.cart_items or [],
            'submitted_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }
        if include_messages:
            data['messages'] = [message.to_dict() for message in self.messages]
        return data


class EnquiryMessage(db.Model):
    """One message in an enquiry conversation."""
    __tablename__ = 'enquiry_messages'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    enquiry_id = db.Column(db.String(36), db.ForeignKey('enquiries.id'), nullable=False, index=True)
    sender_type = db.Column(db.String(20), nullable=False)  # customer, admin, system
    sender_name = db.Column(db.String(120))
    sender_email = db.Column(db.String(120))
    body = db.Column(db.Text, nullable=False)
    external_message_id = db.Column(db.String(500), unique=True, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    def to_dict(self):
        return {
            'id': self.id,
            'enquiry_id': self.enquiry_id,
            'sender_type': self.sender_type,
            'sender_name': self.sender_name,
            'sender_email': self.sender_email,
            'body': self.body,
            'created_at': self.created_at.isoformat(),
        }


class PasswordResetToken(db.Model):
    """Password reset token model"""
    __tablename__ = 'password_reset_tokens'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    token = db.Column(db.String(500), unique=True, nullable=False, index=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    used = db.Column(db.Boolean, default=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
