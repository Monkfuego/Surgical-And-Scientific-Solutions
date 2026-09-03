"""
Authentication API routes
"""
from flask import Blueprint, request, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import User, EmailVerification, PasswordResetToken, db
from utils import success_response, error_response, token_required, validate_email
from datetime import datetime, timedelta
import secrets
import hashlib
import os
import smtplib
from email.message import EmailMessage
import requests

def _send_email(to_email, subject, body):
    server = os.getenv('MAIL_SERVER')
    username = os.getenv('MAIL_USERNAME')
    password = os.getenv('MAIL_PASSWORD')
    if not server or not username or not password:
        raise RuntimeError('Email service is not configured')
    message = EmailMessage()
    message['Subject'] = subject
    message['From'] = os.getenv('MAIL_DEFAULT_SENDER', username)
    message['To'] = to_email
    message.set_content(body)
    with smtplib.SMTP(server, int(os.getenv('MAIL_PORT', '587')), timeout=20) as smtp:
        if os.getenv('MAIL_USE_TLS', 'True').lower() == 'true':
            smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)

def _hash_code(code):
    return hashlib.sha256(code.encode('utf-8')).hexdigest()

auth_bp = Blueprint('auth', __name__, url_prefix='/auth')

@auth_bp.route('/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        data = request.get_json() or {}
        
        # Validate required fields
        required = ['name', 'email', 'password']
        if not all(field in data for field in required):
            return error_response('Missing required fields', 400)
        
        # Validate email
        data['email'] = data['email'].strip().lower()
        if not validate_email(data['email']):
            return error_response('Invalid email format', 400)
        if len(data['password']) < 8:
            return error_response('Password must be at least 8 characters', 400)
        
        # Check if user already exists
        if User.query.filter_by(email=data['email']).first():
            return error_response('Email already registered', 400)
        
        # Create user pending email verification
        user = User(
            name=data['name'],
            email=data['email'],
            phone=data.get('phone'),
            organization=data.get('organization'),
            role='customer',
            is_active=False,
            email_verified=False,
        )
        user.set_password(data['password'])
        db.session.add(user)
        db.session.commit()

        code = f"{secrets.randbelow(1000000):06d}"
        verification = EmailVerification(
            user_id=user.id,
            code_hash=_hash_code(code),
            expires_at=datetime.utcnow() + timedelta(minutes=10),
        )
        db.session.add(verification)
        db.session.commit()
        try:
            _send_email(
                user.email,
                'Verify your Surgical & Scientific Solutions account',
                f'Your verification code is {code}. It expires in 10 minutes.',
            )
        except Exception as mail_error:
            current_app.logger.exception('Verification email delivery failed for %s', user.email)
            db.session.delete(verification)
            db.session.delete(user)
            db.session.commit()
            return error_response('We could not send the verification email right now. Please try again shortly.', 503)

        return success_response({'email': user.email}, 'Verification code sent', 201)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.get_json() or {}
        
        # Validate required fields
        if not data.get('email') or not data.get('password'):
            return error_response('Email and password required', 400)
        
        data['email'] = data['email'].strip().lower()
        # Find user
        user = User.query.filter_by(email=data['email']).first()
        if not user or not user.check_password(data['password']):
            return error_response('Invalid email or password', 401)
        
        if not user.is_active or not user.email_verified:
            return error_response('Please verify your email before logging in', 403)
        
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
        data = request.get_json() or {}
        
        if not data.get('email'):
            return error_response('Email required', 400)
        
        user = User.query.filter_by(email=data['email']).first()
        if not user:
            # Don't reveal if email exists
            return success_response({}, 'If email exists, reset link will be sent')
        
        PasswordResetToken.query.filter_by(user_id=user.id, used=False).delete()
        token = secrets.token_urlsafe(48)
        db.session.add(PasswordResetToken(
            user_id=user.id,
            token=token,
            expires_at=datetime.utcnow() + timedelta(hours=1),
        ))
        db.session.commit()
        reset_url = f"{os.getenv('FRONTEND_URL', 'http://localhost:5173').rstrip('/')}/reset-password?token={token}"
        try:
            _send_email(
                user.email,
                'Reset your Surgical & Scientific Solutions password',
                f'Use this link to reset your password. It expires in 1 hour:\n\n{reset_url}',
            )
        except Exception:
            current_app.logger.exception('Password reset email delivery failed for %s', user.email)
            return error_response('We could not send the password reset email right now. Please try again shortly.', 503)
        
        return success_response({}, 'Password reset link sent to email')
    except Exception as e:
        return error_response(str(e), 500)

@auth_bp.route('/verify-email', methods=['POST'])
def verify_email():
    try:
        data = request.get_json() or {}
        email = str(data.get('email', '')).strip().lower()
        code = str(data.get('code', '')).strip()
        user = User.query.filter_by(email=email).first()
        verification = EmailVerification.query.join(User, EmailVerification.user_id == User.id).filter(
            User.email == email
        ).order_by(EmailVerification.created_at.desc()).first()
        if not user or not verification or verification.expires_at < datetime.utcnow() or verification.code_hash != _hash_code(code):
            return error_response('Invalid or expired verification code', 400)
        user.email_verified = True
        user.is_active = True
        db.session.delete(verification)
        db.session.commit()
        return success_response({
            'user': user.to_dict(),
            'token': create_access_token(identity=user.id),
        }, 'Email verified successfully')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@auth_bp.route('/resend-verification', methods=['POST'])
def resend_verification():
    try:
        data = request.get_json() or {}
        email = str(data.get('email', '')).strip().lower()
        user = User.query.filter_by(email=email).first()
        if not user or user.email_verified:
            return success_response({}, 'If the account needs verification, a new code has been sent')
        EmailVerification.query.filter_by(user_id=user.id).delete()
        code = f"{secrets.randbelow(1000000):06d}"
        db.session.add(EmailVerification(
            user_id=user.id,
            code_hash=_hash_code(code),
            expires_at=datetime.utcnow() + timedelta(minutes=10),
        ))
        db.session.commit()
        try:
            _send_email(
                user.email,
                'Your new Surgical & Scientific Solutions verification code',
                f'Your new verification code is {code}. It expires in 10 minutes.',
            )
        except Exception:
            current_app.logger.exception('Verification email resend failed for %s', user.email)
            db.session.rollback()
            return error_response('We could not send a new verification email right now. Please try again shortly.', 503)
        return success_response({}, 'A new verification code has been sent')
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@auth_bp.route('/google', methods=['POST'])
def google_login():
    try:
        credential = (request.get_json() or {}).get('credential')
        client_id = os.getenv('GOOGLE_CLIENT_ID')
        if not credential or not client_id:
            return error_response('Google authentication is not configured', 503)
        response = requests.get(
            'https://oauth2.googleapis.com/tokeninfo',
            params={'id_token': credential},
            timeout=10,
        )
        if response.status_code != 200:
            return error_response('Invalid Google credential', 401)
        profile = response.json()
        if profile.get('aud') != client_id or profile.get('email_verified') != 'true':
            return error_response('Google credential verification failed', 401)
        email = profile['email'].strip().lower()
        user = User.query.filter_by(email=email).first()
        if not user:
            user = User(
                name=profile.get('name') or email.split('@')[0],
                email=email,
                role='customer',
                is_active=True,
                email_verified=True,
            )
            db.session.add(user)
        else:
            user.email_verified = True
            user.is_active = True
        db.session.commit()
        return success_response({
            'user': user.to_dict(),
            'token': create_access_token(identity=user.id),
        }, 'Google authentication successful')
    except requests.RequestException:
        return error_response('Google authentication service unavailable', 503)
    except Exception as e:
        db.session.rollback()
        return error_response(str(e), 500)

@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    """Reset password with token"""
    try:
        data = request.get_json()
        
        if not data.get('token') or not data.get('password'):
            return error_response('Token and password required', 400)
        if len(data['password']) < 8:
            return error_response('Password must be at least 8 characters', 400)
        reset = PasswordResetToken.query.filter_by(token=data['token'], used=False).first()
        if not reset or reset.expires_at < datetime.utcnow():
            return error_response('Invalid or expired password reset link', 400)
        user = User.query.get(reset.user_id)
        if not user:
            return error_response('Invalid or expired password reset link', 400)
        user.set_password(data['password'])
        reset.used = True
        db.session.commit()
        return success_response({}, 'Password reset successful')
    except Exception as e:
        return error_response(str(e), 500)
