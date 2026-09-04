"""
Settings/Public API routes
"""
from flask import Blueprint
from cache_utils import cached_public_response
from utils import success_response
import os

settings_bp = Blueprint('settings', __name__, url_prefix='/settings')

@settings_bp.route('/public', methods=['GET'])
def get_public_settings():
    """Get public settings"""
    data = cached_public_response('settings:public', lambda: {
        'site_name': os.getenv('SITE_NAME', 'Surgical And Scientific Solutions'),
        'contact_email': os.getenv('CONTACT_EMAIL', 'surgicalandscientificsolutions@gmail.com'),
        'contact_phone': os.getenv('CONTACT_PHONE', '7073484828'),
        'landline': os.getenv('LANDLINE', '0141-4376908'),
        'whatsapp': os.getenv('WHATSAPP', ''),
        'address': os.getenv('ADDRESS', 'Basement of Plot No B-1/8, Gandhi Path, Chitrakoot, Vaishali Nagar, Jaipur – 302021'),
        'gstin': os.getenv('GSTIN', '08AHYPB0684J1ZV'),
        'drug_license': os.getenv('DRUG_LICENSE', 'DRUG/2025-26/141185-141186'),
        'social_links': {
            'linkedin': os.getenv('LINKEDIN_URL', ''),
            'facebook': os.getenv('FACEBOOK_URL', '')
        }
    }, ttl_seconds=300)
    return success_response(data, cache_seconds=300)
