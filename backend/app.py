"""
Flask Backend Application
Main entry point for the Surgical And Scientific Solutions API
"""
import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv

from config import config
from models import db
from routes_auth import auth_bp
from routes_products import products_bp
from routes_categories import categories_bp
from routes_enquiries import enquiries_bp
from routes_settings import settings_bp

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
    CORS(app)
    jwt = JWTManager(app)
    
    # Register blueprints with API prefix
    api_prefix = app.config.get('API_BASE_URL', '/api/v1')
    app.register_blueprint(auth_bp, url_prefix=api_prefix)
    app.register_blueprint(products_bp, url_prefix=api_prefix)
    app.register_blueprint(categories_bp, url_prefix=api_prefix)
    app.register_blueprint(enquiries_bp, url_prefix=api_prefix)
    app.register_blueprint(settings_bp, url_prefix=api_prefix)
    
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
