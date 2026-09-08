# Surgical And Scientific Solutions
   
Medical, surgical, and laboratory supplies storefront with a React/Vite frontend, Flask API, Supabase PostgreSQL database, Cloudinary media storage, and Gmail email delivery. 

**Production:** https://surgical-and-scientific-solutions-r.vercel.app

## Stack 

| Area | Technology | 
| --- | --- |
| Storefront | React 18, Vite, React Router, React Query, Tailwind CSS |
| API | Flask, SQLAlchemy, Flask-JWT-Extended, Flask-CORS |
| Database | PostgreSQL through Supabase Session Pooler |
| Media | Cloudinary |
| Email | Gmail SMTP with branded HTML templates |
| Hosting | Vercel Services: Vite frontend and Python backend |

## Features

- Product catalogue with search, category filters, featured products, stock and availability.
- Ecommerce-style product gallery with thumbnails, swipe, keyboard navigation, zoom lightbox, and alternate product-card imagery.
- Persistent cart with product images, quantities, prices, and quote selections.
- Request-quote and contact enquiry forms.
- Quote emails containing product images, quantities, unit prices, line subtotals, and estimated overall subtotal.
- Persistent enquiry tickets with customer and admin conversation messages.
- Admin replies sent by email and saved in the dashboard thread.
- Customer email replies imported from the same Gmail mailbox through IMAP or an inbound webhook.
- Admin dashboard for products, product images, suppliers, categories, hero images, active carts, and live enquiries.
- JWT authentication, email verification, Google sign-in support, and password reset.
- Vercel SPA fallback routing so direct loads of client routes do not return 404.

## Project Structure

```text
src/
  admin/                 Admin dashboard pages and API client
  components/            Storefront and shared components
  hooks/                 React data hooks
  lib/                   Auth, cart, categories, and local stores
  pages/                 Public application pages
backend/
  app.py                 Flask application factory and Vercel entrypoint
  config.py              Environment-based configuration
  models.py              SQLAlchemy models
  mail_utils.py          Branded email templates and SMTP sender
  routes_*.py            API route modules
  requirements.txt       Python dependencies
public/ 
  manifest.json          Frontend web manifest
vercel.json              Frontend/backend services and routing
```

## Local Development

### Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
python app.py
```

The API runs at `http://localhost:5000/api/v1`.

### Frontend

```bash
npm install
npm run dev
```

The Vite frontend runs at `http://localhost:5173`.

Useful existing commands:

```bash
npm run lint
npm run build
```

## Environment Variables

### Frontend

Create `.env` in the repository root:

```env
VITE_API_BASE_URL=/api/v1
VITE_MEDIA_BASE_URL=
```

For local development, use:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_MEDIA_BASE_URL=http://localhost:5000
```

### Backend

Create `backend/.env`:

```env
FLASK_ENV=production
SECRET_KEY=replace-with-a-long-random-value
JWT_SECRET_KEY=replace-with-a-long-random-value
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres

CLOUDINARY_URL=cloudinary://<key>:<secret>@<cloud-name>

MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=True
MAIL_USERNAME=<gmail-address>
MAIL_PASSWORD=<gmail-app-password>
MAIL_DEFAULT_SENDER=<gmail-address>

FRONTEND_URL=https://surgical-and-scientific-solutions-r.vercel.app
CORS_ORIGINS=https://surgical-and-scientific-solutions-r.vercel.app
ENQUIRY_NOTIFICATION_EMAILS=surgicalandscientificsolution@gmail.com,sghosebiswas123@gmail.com

ADMIN_USERS_JSON=[{"name":"Admin User","email":"admin@example.com","password":"change-this-password"}]
GOOGLE_CLIENT_ID=
```

Never commit `.env` files, SMTP passwords, database passwords, or Cloudinary secrets. Gmail requires an App Password when two-step verification is enabled.

## Enquiry Email Ticketing

When a customer submits an enquiry:

1. An enquiry ticket is created immediately.
2. The first customer message is saved in `enquiry_messages`.
3. The customer receives a branded acknowledgement email.
4. The two configured notification recipients receive the enquiry.
5. Quote cart items and estimated subtotal are included in the customer and admin emails.
6. The admin can reply from `/admin/enquiries`.
7. Admin replies are emailed to the customer and appended to the ticket.

The acknowledgement and admin reply subjects contain the ticket marker:

```text
[Enquiry <ticket-id>]
```

### Receiving customer replies with the same Gmail mailbox

Use the same address as `MAIL_USERNAME` for `INBOUND_REPLY_EMAIL`:

```env
INBOUND_REPLY_EMAIL=<same-gmail-address-as-MAIL_USERNAME>
MAIL_INBOX_SYNC=true
MAIL_IMAP_SERVER=imap.gmail.com
MAIL_IMAP_PORT=993
```

Enable IMAP in Gmail. The admin enquiry list synchronizes recent messages from the inbox and matches replies by ticket ID and customer email.

The optional inbound endpoint is:

```text
POST /api/v1/enquiries/inbound
```

Configure an inbound email provider to send JSON to that endpoint and set:

```env
INBOUND_EMAIL_WEBHOOK_SECRET=replace-with-a-random-secret
```

Send the secret in `X-Inbound-Email-Secret`:

```json
{
  "subject": "[Enquiry ticket-id] Re: your message",
  "from_email": "customer@example.com",
  "from_name": "Customer Name",
  "text": "Customer reply",
  "message_id": "<unique-provider-message-id>",
  "enquiry_id": "ticket-id"
}
```

The endpoint rejects unauthorized requests, mismatched customer addresses, unknown tickets, and duplicate message IDs.

## API Overview

Base URL: `/api/v1`

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register and send verification email |
| POST | `/auth/verify-email` | Public | Verify account code |
| POST | `/auth/login` | Public | Authenticate and return JWT |
| GET | `/auth/me` | JWT | Get current user |
| POST | `/auth/forgot-password` | Public | Send password reset email |
| POST | `/auth/reset-password` | Public | Reset password |
| GET | `/products` | Public | List products |
| GET | `/products/<slug>` | Public | Get product detail |
| GET | `/categories` | Public | List categories |
| POST | `/enquiries` | Public | Create enquiry and ticket |
| GET | `/enquiries` | Admin | List enquiries and synchronize IMAP replies |
| GET | `/enquiries/<id>` | Admin | Get ticket and complete conversation |
| PUT | `/enquiries/<id>/status` | Admin | Change ticket status |
| POST | `/enquiries/<id>/reply` | Admin | Email customer and append admin message |
| POST | `/enquiries/inbound` | Webhook secret | Append inbound customer email |
| GET/POST/PUT/DELETE | `/admin/products...` | Admin | Manage products and images |
| GET/POST/PUT/DELETE | `/admin/suppliers...` | Admin | Manage suppliers |
| GET/POST/PUT/DELETE | `/categories...` | Admin | Manage categories |

## Database Notes

- `DATABASE_URL` uses Supabase PostgreSQL in production.
- SQLite is used as a local fallback when configured by the development settings.
- Startup creates missing tables and applies guarded additions for legacy columns.
- Enquiry conversations are stored in `enquiry_messages`.
- Product images are stored in Cloudinary. Vercel's filesystem is read-only and must not be used for persistent uploads.

## Deployment

`vercel.json` defines:

- A Vite frontend service rooted at the repository root.
- A Flask backend service rooted at `backend/` with `app.py` as the entrypoint.
- `/api/*` routing to the backend service.
- A frontend SPA fallback to `index.html`.

Pushes to `master` trigger Vercel deployment. Preview deployments protected by Vercel SSO may redirect static files such as `/manifest.json`; test the public production domain or adjust Vercel Deployment Protection for previews.

Before production use:

- Replace all example secrets.
- Use a Gmail App Password.
- Enable Gmail IMAP if using inbox synchronization.
- Remove any `reset_password` flags from `ADMIN_USERS_JSON` after provisioning.
- Confirm Cloudinary, Supabase, SMTP, and CORS settings in Vercel.


Mock or Mog or Dog or bleh or Monk

