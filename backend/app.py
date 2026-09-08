"""
Flask Backend Application
Main entry point for the Surgical And Scientific Solutions API
"""
import os
import json
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import importlib
from dotenv import load_dotenv
from sqlalchemy import inspect as sqlalchemy_inspect

# Load environment variables before importing configuration classes that read them.
load_dotenv()

from config import config
from models import db, User, Category, EnquiryMessage
from routes_auth import auth_bp
from routes_products import products_bp
from routes_categories import categories_bp
from routes_enquiries import enquiries_bp
from routes_settings import settings_bp
from routes_admin_suppliers import suppliers_bp
from routes_admin_products import admin_products_bp
from routes_admin_dashboard import dashboard_bp

def create_app(config_name=None):
    """Application factory"""
    if config_name is None:
        config_name = os.getenv('FLASK_ENV') or ('production' if os.getenv('VERCEL') else 'development')
    
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    
    # Initialize extensions
    db.init_app(app)
    api_prefix = app.config.get('API_BASE_URL', '/api/v1')
    
    # CORS Configuration - Allow frontend
    CORS(app, resources={
        r"/api/*": {
            "origins": os.getenv('CORS_ORIGINS', 'http://localhost:5173').split(','),
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "supports_credentials": True
        }
    }, automatic_options=True)

    @app.after_request
    def prevent_private_api_caching(response):
        """Never let Vercel cache authentication, admin, or ticket responses."""
        private_prefixes = (
            f'{api_prefix}/auth',
            f'{api_prefix}/admin',
            f'{api_prefix}/enquiries',
            f'{api_prefix}/settings/admin',
        )
        if request.path.startswith(private_prefixes):
            response.headers['Cache-Control'] = 'no-store, max-age=0'
            response.headers['Pragma'] = 'no-cache'
        return response
    
    try:
        JWTManager = importlib.import_module('flask_jwt_extended').JWTManager
    except ModuleNotFoundError as error:
        if error.name == 'flask_jwt_extended':
            raise RuntimeError(
                'flask-jwt-extended is required. Install it with: '
                'pip install flask-jwt-extended'
            ) from error
        raise

    jwt = JWTManager(app)
    
    # Serve uploaded files
    upload_folder = os.path.join(os.path.dirname(__file__), 'uploads')
    
    @app.route('/uploads/<path:filename>')
    def serve_upload(filename):
        if not os.path.isdir(upload_folder):
            return jsonify({'success': False, 'message': 'Local media storage is not available'}), 404
        return send_from_directory(upload_folder, filename)
    
    # Register blueprints with API prefix
    def register_api_blueprint(blueprint):
        """Keep each blueprint's resource prefix under the shared API prefix."""
        resource_prefix = blueprint.url_prefix or ''
        app.register_blueprint(
            blueprint,
            url_prefix=f"{api_prefix}{resource_prefix}"
        )

    # Public routes
    register_api_blueprint(auth_bp)
    register_api_blueprint(products_bp)
    register_api_blueprint(categories_bp)
    register_api_blueprint(enquiries_bp)
    register_api_blueprint(settings_bp)

    # Admin routes
    register_api_blueprint(suppliers_bp)
    register_api_blueprint(admin_products_bp)
    register_api_blueprint(dashboard_bp)
    
    # Health check endpoint
    @app.route('/health', methods=['GET'])
    def health():
        return jsonify({'status': 'healthy'}), 200
    
    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'success': False, 'message': 'Endpoint not found'}), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({'success': False, 'message': 'Internal server error'}), 500
    
    # Create database tables
    with app.app_context():
        db.create_all()
        product_columns = {column['name'] for column in sqlalchemy_inspect(db.engine).get_columns('products')}
        for name, definition in (
            ('has_variants', 'BOOLEAN DEFAULT FALSE'),
            ('variant_attributes', 'JSON'),
            ('variants', 'JSON'),
            ('mrp_price', 'FLOAT'),
            ('selling_price', 'FLOAT'),
        ):
            if name not in product_columns:
                db.session.execute(db.text(f'ALTER TABLE products ADD COLUMN {name} {definition}'))
        if 'logo_url' not in {column['name'] for column in sqlalchemy_inspect(db.engine).get_columns('suppliers')}:
            db.session.execute(db.text('ALTER TABLE suppliers ADD COLUMN logo_url VARCHAR(500)'))
        db.session.commit()
        default_categories = [
            ('patient-care', 'Patient Assessment & Care'),
            ('tapes-bandages-gauzes', 'Tapes, Bandages & Gauzes'),
            ('surgical-instruments', 'Surgical Instruments'),
            ('physiotherapy', 'Physiotherapy & Rehabilitation'),
            ('biomedical-waste-bags', 'Biomedical Waste Management'),
            ('sterilization', 'Sterilization & Infection Control'),
            ('chemicals', 'Chemicals & Laboratory Supplies'),
            ('hospital-garments', 'Hospital Garments & Linen'),
            ('hospital-essentials', 'Hospital Essentials & General Supplies'),
        ]
        legacy_category_slugs = {
            'patient-assessment-care': 'patient-care',
            'physiotherapy-rehabilitation': 'physiotherapy',
            'biomedical-waste-management': 'biomedical-waste-bags',
            'sterilization-infection-control': 'sterilization',
            'chemicals-laboratory-supplies': 'chemicals',
            'hospital-garments-linen': 'hospital-garments',
            'hospital-essentials-general-supplies': 'hospital-essentials',
        }
        existing_categories = {category.slug: category for category in Category.query.all()}
        for legacy_slug, current_slug in legacy_category_slugs.items():
            legacy_category = existing_categories.get(legacy_slug)
            if legacy_category and current_slug not in existing_categories:
                legacy_category.slug = current_slug
                existing_categories[current_slug] = legacy_category
                del existing_categories[legacy_slug]

        existing_category_slugs = set(existing_categories)
        for slug, name in default_categories:
            if slug not in existing_category_slugs:
                db.session.add(Category(slug=slug, name=name))
        db.session.commit()

        user_columns = {column['name'] for column in sqlalchemy_inspect(db.engine).get_columns('users')}
        if 'email_verified' not in user_columns:
            db.session.execute(db.text('ALTER TABLE users ADD COLUMN email_verified BOOLEAN DEFAULT FALSE'))
            db.session.commit()
        enquiry_columns = {column['name'] for column in sqlalchemy_inspect(db.engine).get_columns('enquiries')}
        if 'reply_message' not in enquiry_columns:
            db.session.execute(db.text('ALTER TABLE enquiries ADD COLUMN reply_message TEXT'))
            db.session.commit()
        if 'replied_at' not in enquiry_columns:
            db.session.execute(db.text('ALTER TABLE enquiries ADD COLUMN replied_at TIMESTAMP'))
            db.session.commit()
        if 'cart_items' not in enquiry_columns:
            db.session.execute(db.text('ALTER TABLE enquiries ADD COLUMN cart_items JSON'))
            db.session.commit()
        db.create_all()
        configured_admins = os.getenv('ADMIN_USERS_JSON', '')
        if configured_admins:
            try:
                admin_users = json.loads(configured_admins)
            except json.JSONDecodeError as error:
                raise RuntimeError('ADMIN_USERS_JSON must be valid JSON') from error
        elif config_name == 'development':
            admin_users = [{'name': 'Admin User', 'email': 'admin@sss.in', 'password': 'admin123'}]
        else:
            admin_users = []

        for admin_data in admin_users:
            admin_email = str(admin_data.get('email', '')).strip().lower()
            admin_password = str(admin_data.get('password', ''))
            if not admin_email or not admin_password:
                raise RuntimeError('Each ADMIN_USERS_JSON entry needs email and password')
            admin = User.query.filter_by(email=admin_email).first()
            if not admin:
                admin = User(name=admin_data.get('name') or admin_email.split('@')[0], email=admin_email)
                db.session.add(admin)
            admin.role = 'admin'
            admin.is_active = True
            admin.email_verified = True
            if admin_data.get('reset_password', False) or not admin.password_hash:
                admin.set_password(admin_password)

        # Existing administrator records must remain usable after email verification
        # was added, while ordinary users still need to verify their email.
        User.query.filter_by(role='admin').update({
            'is_active': True,
            'email_verified': True,
        }, synchronize_session=False)
        db.session.commit()

    return app

app = create_app()

if __name__ == '__main__':
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=app.config['DEBUG']
    )
