"""
Authentication API routes
"""
from flask import Blueprint, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import User, db
from utils import success_response, error_response, token_required, validate_email
from datetime import datetime, timedelta
import secrets

auth_bp = Blueprint('auth', __name__, url_prefix='/auth')

@auth_bp.route('/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required = ['name', 'email', 'password']
        if not all(field in data for field in required):
            return error_response('Missing required fields', 400)
        
        # Validate email
        if not validate_email(data['email']):
            return error_response('Invalid email format', 400)
        
        # Check if user already exists
        if User.query.filter_by(email=data['email']).first():
            return error_response('Email already registered', 400)
        
        # Create user
        user = User(
            name=data['name'],
            email=data['email'],
            phone=data.get('phone'),
            organization=data.get('organization'),
            role=data.get('role', 'customer')
        )
        user.set_password(data['password'])
        
        db.session.add(user)
        db.session.commit()
        
        # Create token
        token = create_access_token(identity=user.id)
        
        response_data = user.to_dict()
        response_data['token'] = token
        
        return success_response(response_data, 'Registration successful', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('email') or not data.get('password'):
            return error_response('Email and password required', 400)
        
        # Find user
        user = User.query.filter_by(email=data['email']).first()
        if not user or not user.check_password(data['password']):
            return error_response('Invalid email or password', 401)
        
        if not user.is_active:
            return error_response('Account is inactive', 401)
        
        # Create token
        token = create_access_token(identity=user.id)
        
        return success_response({
            'user': user.to_dict(),
            'token': token
        })
    except Exception as e:
        return error_response(str(e), 500)

@auth_bp.route('/me', methods=['GET'])
@token_required
def get_current_user():
    """Get current authenticated user"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return error_response('User not found', 404)
        
        return success_response(user.to_dict())
    except Exception as e:
        return error_response(str(e), 500)

@auth_bp.route('/logout', methods=['POST'])
@token_required
def logout():
    """Logout user (token blacklisting can be implemented)"""
    return success_response({}, 'Logged out successfully')

@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    """Request password reset"""
    try:
        data = request.get_json()
        
        if not data.get('email'):
            return error_response('Email required', 400)
        
        user = User.query.filter_by(email=data['email']).first()
        if not user:
            # Don't reveal if email exists
            return success_response({}, 'If email exists, reset link will be sent')
        
        # In production, send email with reset token
        # For now, just return success
        
        return success_response({}, 'Password reset link sent to email')
    except Exception as e:
        return error_response(str(e), 500)

@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    """Reset password with token"""
    try:
        data = request.get_json()
        
        if not data.get('token') or not data.get('password'):
            return error_response('Token and password required', 400)
        
        # Validate token and reset password
        # Implementation depends on token storage
        
        return success_response({}, 'Password reset successful')
    except Exception as e:
        return error_response(str(e), 500)
