"""
Flask Backend Application
Main entry point for the Surgical And Scientific Solutions API
"""
import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
import importlib
from dotenv import load_dotenv

from config import config
from models import db
from routes_auth import auth_bp
from routes_products import products_bp
from routes_categories import categories_bp
from routes_enquiries import enquiries_bp
from routes_settings import settings_bp
from routes_admin_suppliers import suppliers_bp
from routes_admin_products import admin_products_bp

# Load environment variables
load_dotenv()

def create_app(config_name=None):
    """Application factory"""
    if config_name is None:
        config_name = os.getenv('FLASK_ENV', 'development')
    
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    
    # Initialize extensions
    db.init_app(app)
    
    # CORS Configuration - Allow frontend
    CORS(app, resources={
        r"/api/*": {
            "origins": os.getenv('CORS_ORIGINS', 'http://localhost:5173').split(','),
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "supports_credentials": True
        }
    }, automatic_options=True)
    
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
    os.makedirs(upload_folder, exist_ok=True)
    
    @app.route('/uploads/<path:filename>')
    def serve_upload(filename):
        return send_from_directory(upload_folder, filename)
    
    # Register blueprints with API prefix
    api_prefix = app.config.get('API_BASE_URL', '/api/v1')
    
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
    
    return app

if __name__ == '__main__':
    app = create_app()
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=app.config['DEBUG']
    )
