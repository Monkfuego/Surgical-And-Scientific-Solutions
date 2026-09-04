# Surgical And Scientific Solutions

E-commerce platform for medical, surgical, and laboratory supplies — React/Vite storefront with a Flask REST API, PostgreSQL (Supabase), and Cloudinary media storage. Deployed on Vercel.

**Live site:** https://surgical-and-scientific-solutions-r.vercel.app 

## Tech Stack 

| Layer     | Technology |
|-----------|------------|
| Frontend  | React 18, Vite, Tailwind CSS, React Router, React Query, lucide-react |
| Backend   | Flask, SQLAlchemy, Flask-JWT-Extended, Flask-CORS |
| Database  | PostgreSQL via Supabase (Session Pooler) |
| Media     | Cloudinary (auto-cropped 4:3, 1200×900) |
| Email     | Gmail SMTP (branded HTML templates) |
| Hosting   | Vercel (frontend + Python serverless API) |

## Features

- **Storefront** — product catalogue with category/subcategory filtering, search, featured products
- **Product gallery** — multi-image viewer with thumbnails, arrows, touch swipe, keyboard navigation, and click-to-zoom lightbox (Amazon/Flipkart style); product cards swap to the second image on hover
- **Cart** — per-user cart with checkout selections visible in admin
- **Enquiry system** — contact / request-quote forms post to the API; customer gets an acknowledgment email, admins get a notification email, and admins can reply from the panel (reply is emailed to the customer, ticket-style)
- **Auth** — email + password with 6-digit email verification codes, JWT sessions, Google sign-in (optional), password reset via emailed link
- **Admin panel** (`/admin`) — dashboard with live stats, products (multi-image upload with 4:3 crop), suppliers, categories, hero images, active carts, and enquiries inbox with reply-by-email
- **Branded HTML emails** — verification, password reset, enquiry acknowledgment, admin notification, and admin replies all use themed templates (`#3B131E` brand header)

## Project Structure

```
├── src/
│   ├── pages/            # Storefront pages (Home, Products, ProductDetail, Contact, RequestQuote…)
│   ├── components/       # ProductCard, ProductGallery, EnquiryForm, Layout…
│   ├── admin/            # Admin panel (Dashboard, Products, Suppliers, Categories, Enquiries…)
│   ├── hooks/            # useProducts
│   └── lib/              # cart context, auth context, categories
├── backend/
│   ├── app.py            # Flask app factory + Vercel entrypoint (module-level `app`)
│   ├── config.py         # Environment-based config (SQLite dev / PostgreSQL prod)
│   ├── models.py         # SQLAlchemy models
│   ├── mail_utils.py     # Branded HTML email templates + SMTP sender
│   ├── routes_*.py       # auth, products, categories, enquiries, admin, cart
│   └── requirements.txt
└── vercel.json           # Multi-service deploy config + /api rewrites
```

## Environment Variables

### Frontend (root `.env`)
```
VITE_API_BASE_URL=/api/v1        # relative in production; http://localhost:5000/api/v1 for dev
VITE_MEDIA_BASE_URL=             # blank in production (same origin)
```

### Backend (`backend/.env`)
```
SECRET_KEY=...
JWT_SECRET_KEY=...
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
CLOUDINARY_URL=cloudinary://<key>:<secret>@<cloud_name>
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=True
MAIL_USERNAME=<gmail address>
MAIL_PASSWORD=<gmail app password>
MAIL_DEFAULT_SENDER=<gmail address>
FRONTEND_URL=https://surgical-and-scientific-solutions-r.vercel.app
ENQUIRY_NOTIFICATION_EMAILS=surgicalandscientificsolution@gmail.com,sghosebiswas123@gmail.com
ADMIN_USERS_JSON=[{"email":"...","password":"...","full_name":"...","role":"admin"}]
GOOGLE_CLIENT_ID=                # optional
```

> Passwords containing `@` must be URL-encoded as `%40` in `DATABASE_URL`.

## Local Development

```bash
# Backend
cd backend
pip install -r requirements.txt
python app.py                  # http://localhost:5000

# Frontend (new terminal)
npm install
npm run dev                    # http://localhost:5173
```

## Deployment (Vercel)

`vercel.json` defines two services — the Vite frontend and the Flask backend with `entrypoint: app.py` — plus rewrites routing `/api/*` to the backend. Pushing to `master` triggers a redeploy.

**Production notes:**
- Vercel's filesystem is read-only — no `os.makedirs`/disk writes at import time; all uploads go to Cloudinary.
- New model columns are applied via guarded `ALTER TABLE` blocks in `app.py` (no Alembic).
- After the first admin login, remove `reset_password: true` entries from `ADMIN_USERS_JSON`.

## API Overview

Base path: `/api/v1`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | — | Register; sends verification code email |
| POST | `/auth/verify-email` | — | Verify 6-digit code, returns JWT |
| POST | `/auth/resend-verification` | — | Resend code |
| POST | `/auth/login` | — | Login, returns JWT |
| POST | `/auth/google` | — | Google sign-in |
| GET | `/auth/me` | JWT | Current user |
| POST | `/auth/forgot-password` | — | Emails reset link (1-hour token) |
| POST | `/auth/reset-password` | — | Reset with token |
| GET | `/products`, `/products/<slug>` | — | Public catalogue |
| GET | `/categories`, `/categories/<slug>` | — | Public categories |
| POST | `/enquiries` | — | Submit enquiry (emails customer + admins) |
| GET | `/enquiries` | Admin | List enquiries |
| GET/PUT | `/enquiries/<id>`, `/<id>/status` | Admin | Detail / status update |
| POST | `/enquiries/<id>/reply` | Admin | Reply — emailed to customer |
| GET/POST/PUT/DELETE | `/admin/products…` | Admin | Product + image management |
| GET/POST/PUT/DELETE | `/admin/suppliers…` | Admin | Supplier management |
| GET | `/cart`, `/admin/carts` | JWT / Admin | Cart sync & monitoring |
```
ngl I am mocking hahahaha
