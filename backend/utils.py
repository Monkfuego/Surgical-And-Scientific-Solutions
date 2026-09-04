"""
Utility functions for authentication and responses
"""
from functools import wraps
from flask import request, jsonify, make_response
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from models import User, db
from cache_utils import public_cache

def token_required(f):
    """Decorator for endpoints that require authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if request.method == 'OPTIONS':
            return make_response('', 204)
        try:
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            if not user or not user.is_active:
                return error_response('User not found or inactive', 401)
            return f(*args, **kwargs)
        except Exception as e:
            return error_response('Unauthorized', 401)
    return decorated_function

def admin_required(f):
    """Decorator for endpoints that require admin role"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if request.method == 'OPTIONS':
            return make_response('', 204)
        try:
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            if not user or user.role != 'admin':
                return error_response('Admin access required', 403)
            return f(*args, **kwargs)
        except Exception as e:
            return error_response('Unauthorized', 401)
    return decorated_function

def success_response(data, message='Success', status_code=200, cache_seconds=None):
    """Format a success response"""
    response = jsonify({
        'success': True,
        'data': data,
        'message': message
    })
    if cache_seconds is not None:
        response.headers['Cache-Control'] = (
            f'public, max-age={cache_seconds}, s-maxage={cache_seconds}, '
            'stale-while-revalidate=300, stale-if-error=600'
        )
    return response, status_code

def error_response(message, status_code=400):
    """Format an error response"""
    return jsonify({
        'success': False,
        'message': message
    }), status_code


def invalidate_public_cache(*prefixes):
    """Invalidate cached public responses after a catalog/settings mutation."""
    for prefix in prefixes:
        public_cache.invalidate_prefix(prefix)

def validate_email(email):
    """Validate email format"""
    import re
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def paginate(query, page=1, per_page=20):
    """Paginate a query and return data with pagination info"""
    page = max(1, int(page))
    per_page = min(int(per_page), 100)
    
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    return {
        'items': [item.to_dict() for item in pagination.items],
        'pagination': {
            'total': pagination.total,
            'pages': pagination.pages,
            'current_page': page,
            'per_page': per_page
        }
    }
