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

Products expose `mrp_price` and `selling_price`; `base_price` remains as a
legacy compatibility alias for the SSS selling price. Variant products store
the same two prices, SKU, stock, availability, image, and flexible attribute
values inside each variant combination. Variant attributes can be combined
freely, such as Size × Colour, and the admin UI can generate the combinations.

### Categories
- `GET /api/v1/categories` - Get all categories
- `GET /api/v1/categories/:slug` - Get category by slug
- `POST /api/v1/categories` - Create category (admin only)

### Enquiries
- `POST /api/v1/enquiries` - Submit enquiry
- `GET /api/v1/enquiries` - Get all enquiries (admin only)
- `GET /api/v1/enquiries/:id` - Get single enquiry (admin only)
- `PUT /api/v1/enquiries/:id/status` - Update enquiry status (admin only)
- `POST /api/v1/enquiries/:id/reply` - Send an admin reply and append it to the ticket (admin only)
- `POST /api/v1/enquiries/inbound` - Record a customer email reply from an inbound-mail webhook

### Settings
- `GET /api/v1/settings/public` - Get public settings
- `POST /api/v1/settings/admin/brochure` - Upload or replace the public company brochure PDF (admin only)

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
- Public products, product details, categories, and settings use short-lived process-local
  caching with browser and Vercel CDN cache headers. Catalog writes invalidate the relevant
  cache entries.
- Production database connections use bounded pooling and a connection timeout to avoid
  exhausting the hosted PostgreSQL connection limit. Private auth, enquiry, and admin
  responses are not cached.
- JWT authentication with Flask-JWT-Extended
- CORS enabled for frontend communication
- Password hashing with werkzeug.security

## Production start command

```bash
gunicorn --chdir backend app:app
```

Set `FLASK_ENV=production`, `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS`,
`FRONTEND_URL`, mail settings, and `CLOUDINARY_URL` in the hosting provider.

For persistent email conversations, configure:

- `INBOUND_REPLY_EMAIL` - the mailbox/address configured with your inbound email provider
- `INBOUND_EMAIL_WEBHOOK_SECRET` - secret required by `POST /api/v1/enquiries/inbound`
- `MAIL_INBOX_SYNC` - set to `true` (default) to enable Gmail/IMAP reply imports
- `MAIL_IMAP_SERVER` / `MAIL_IMAP_PORT` - optional IMAP server settings; defaults to `imap.gmail.com` / `993`
- `MAIL_TIMEOUT` / `MAIL_IMAP_TIMEOUT` - outbound SMTP and IMAP connection timeouts; both default to 10 and 5 seconds

The customer-facing reply emails include `[Enquiry <ticket-id>]` in the subject and
set `Reply-To` to `INBOUND_REPLY_EMAIL`. Configure the mailbox/provider to forward
incoming messages to the inbound endpoint using this JSON shape:

```json
{
  "subject": "[Enquiry ticket-id] Re: your message",
  "from_email": "customer@example.com",
  "from_name": "Customer Name",
  "text": "The customer's reply",
  "message_id": "<provider-message-id>",
  "enquiry_id": "ticket-id"
}
```

The webhook secret must be sent as the `X-Inbound-Email-Secret` header. Inbound
messages are rejected if the sender email does not match the ticket customer, and
duplicate provider message IDs are ignored.

When `MAIL_USERNAME` and `MAIL_PASSWORD` are configured, the selected-ticket refresh
action starts a mailbox synchronization for the last 50 messages. Gmail users must
enable IMAP and use an app password. This fallback means a separate inbound
provider is not required for Gmail, although the webhook remains available for
real-time provider integrations.

Uploaded product images are stored in Cloudinary under `sss/products`, and the
company brochure is stored as a Cloudinary raw resource under `sss/brochures`.
The brochure URL is persisted in the `site_settings` table. Do not rely on the
local `backend/uploads` directory in production.
