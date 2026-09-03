# Backend - Flask API

This is the Flask backend API for the Surgical And Scientific Solutions web application.

## Setup

### 1. Create Virtual Environment
```bash
cd backend
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 4. Run Development Server
```bash
python app.py
# or
flask run
```

The API will be available at `http://localhost:5000/api/v1`

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `GET /api/v1/auth/me` - Get current user (requires auth)
- `POST /api/v1/auth/logout` - Logout user
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password

### Products
- `GET /api/v1/products` - Get all products (with filtering)
- `GET /api/v1/products/:slug` - Get product by slug
- `POST /api/v1/products` - Create product (admin only)

### Categories
- `GET /api/v1/categories` - Get all categories
- `GET /api/v1/categories/:slug` - Get category by slug
- `POST /api/v1/categories` - Create category (admin only)

### Enquiries
- `POST /api/v1/enquiries` - Submit enquiry
- `GET /api/v1/enquiries` - Get all enquiries (admin only)
- `GET /api/v1/enquiries/:id` - Get single enquiry (admin only)
- `PUT /api/v1/enquiries/:id/status` - Update enquiry status (admin only)

### Settings
- `GET /api/v1/settings/public` - Get public settings

## Database Models

- **User** - User accounts with authentication
- **Category** - Product categories
- **Product** - Product listings
- **Enquiry** - Contact form submissions
- **PasswordResetToken** - Password reset tokens

## Environment Variables

See `.env.example` for all available configuration options.

## Development Notes

- Uses PostgreSQL when `DATABASE_URL` is configured; SQLite is only a local fallback.
- JWT authentication with Flask-JWT-Extended
- CORS enabled for frontend communication
- Password hashing with werkzeug.security

## Production start command

```bash
gunicorn --chdir backend app:app
```

Set `FLASK_ENV=production`, `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS`,
`FRONTEND_URL`, mail settings, and `CLOUDINARY_URL` in the hosting provider.

Uploaded product images are stored in Cloudinary under `sss/products`; do not
rely on the local `backend/uploads` directory in production.
