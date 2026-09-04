"""
Settings/Public API routes
"""
import os
from urllib.parse import unquote, urlparse

import cloudinary
import cloudinary.uploader
from cloudinary.exceptions import Error as CloudinaryError
from flask import Blueprint, request
from sqlalchemy.exc import SQLAlchemyError

from cache_utils import cached_public_response
from models import SiteSetting, db
from utils import admin_required, error_response, invalidate_public_cache, success_response

cloudinary_url = os.getenv('CLOUDINARY_URL')
if cloudinary_url:
    parsed_cloudinary = urlparse(cloudinary_url)
    cloudinary.config(
        cloud_name=parsed_cloudinary.hostname,
        api_key=parsed_cloudinary.username,
        api_secret=unquote(parsed_cloudinary.password or ''),
        secure=True,
    )

settings_bp = Blueprint('settings', __name__, url_prefix='/settings')

def _public_settings():
    brochure = SiteSetting.query.get('brochure_url')
    return {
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
        },
        'brochure_url': brochure.value if brochure else '',
    }

@settings_bp.route('/public', methods=['GET'])
def get_public_settings():
    """Get public settings"""
    data = cached_public_response('settings:public', _public_settings, ttl_seconds=300)
    return success_response(data, cache_seconds=300)

@settings_bp.route('/admin/brochure', methods=['POST'])
@admin_required
def upload_brochure():
    """Upload the public company brochure to Cloudinary raw storage."""
    brochure = request.files.get('brochure')
    if not brochure or not brochure.filename:
        return error_response('Please select a PDF brochure', 400)
    if not brochure.filename.lower().endswith('.pdf'):
        return error_response('Only PDF brochures are supported', 400)

    brochure.stream.seek(0, os.SEEK_END)
    file_size = brochure.stream.tell()
    brochure.stream.seek(0)
    if file_size > 10 * 1024 * 1024:
        return error_response('The brochure must be 10 MB or smaller', 400)
    if not cloudinary_url:
        return error_response('Cloudinary storage is not configured', 503)

    try:
        result = cloudinary.uploader.upload(
            brochure.stream,
            folder='sss/brochures',
            public_id='company-brochure',
            resource_type='raw',
            overwrite=True,
            invalidate=True,
        )
        setting = SiteSetting.query.get('brochure_url')
        if setting:
            setting.value = result['secure_url']
        else:
            setting = SiteSetting(key='brochure_url', value=result['secure_url'])
            db.session.add(setting)
        db.session.commit()
        invalidate_public_cache('settings:')
        return success_response({'url': setting.value}, 'Brochure uploaded successfully')
    except (CloudinaryError, SQLAlchemyError):
        db.session.rollback()
        return error_response('Brochure upload failed', 502)
