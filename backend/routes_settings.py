"""
Settings/Public API routes
"""
from flask import Blueprint
from utils import success_response
import os

settings_bp = Blueprint('settings', __name__, url_prefix='/settings')

@settings_bp.route('/public', methods=['GET'])
def get_public_settings():
    """Get public settings"""
    data = {
        'site_name': os.getenv('SITE_NAME', 'Surgical And Scientific Solutions'),
        'contact_email': os.getenv('CONTACT_EMAIL', 'info@example.com'),
        'contact_phone': os.getenv('CONTACT_PHONE', '+91-XXXXXXXXXX'),
        'whatsapp': os.getenv('WHATSAPP', ''),
        'address': os.getenv('ADDRESS', ''),
        'social_links': {
            'linkedin': os.getenv('LINKEDIN_URL', ''),
            'facebook': os.getenv('FACEBOOK_URL', '')
        }
    }
    return success_response(data)
