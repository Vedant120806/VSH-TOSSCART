# VSH — Neural Future Commerce

A complete, production-ready, multi-vendor-inspired e-commerce marketplace built with **HTML5, Tailwind CSS, Vanilla JavaScript (ES6+), Node.js, Express.js, and SQLite / Turso (libSQL)** — designed from the ground up for **Vercel serverless deployment** with persistent remote storage.

---

## Key Features

- **Original VSH Brand Identity** — Custom geometric SVG monogram & wordmark (light & dark compatible), favicon, and web manifest.
- **Neural Future Commerce Design System** — Light mode default (warm alabaster white), instant Dark mode toggle (deep midnight), glassmorphism headers/modals, smooth CSS & scroll-reveal animations (respects `prefers-reduced-motion`), WCAG Pause/Play banner control.
- **323 Original Products across 19 Categories** — Realistic Indian INR pricing, original descriptions, verified multi-image galleries, technical specs, ratings, verified reviews, SKUs, and inventory audit logs.
- **Full Customer Portal** — Register/Login (bcrypt cost 12, HTTP-only SameSite cookies, DB-backed sessions), 10-digit Indian mobile validation, Forgot/Reset Password flow, Profile & Address Book CRUD, Persistent Cart & Wishlist, Coupon application, Checkout (COD active + Razorpay-ready structure), Order Tracking across 8 statuses, Order Cancellation, Product Comparison (up to 4 products), Recently Viewed, Quick View modal.
- **Advanced Search & Filtering** — Live autocomplete (recent + popular searches), search by name/brand/category/SKU, multi-facet filtering (price range, brand, category, rating, discount, availability, new arrivals, flash sale), 6 sort modes, pagination.
- **Secure Admin Console (`/admin`)** — Strictly separate RBAC authentication, **forced password change on first login**, live SQL-backed analytics dashboard (monthly revenue & category sales charts, low-stock alerts, recent orders, bestsellers), full CRUD for Products (with image upload abstraction for Vercel Blob/Cloudinary), Categories, Orders, Customers (suspend/activate), Discounts, Coupons, Inventory (with audit logs), Blogs, Reviews, Settings & Banners, and SEO Manager.
- **Technical & On-Page SEO** — Per-route server-side injected `<title>`, meta description, canonical URL, Open Graph, Twitter cards, JSON-LD structured data (`Organization`, `Product`, `BreadcrumbList`, `Article`), dynamic `/sitemap.xml`, and `/robots.txt`.
- **3 Original Technical Blog Articles** — Editorial reading experience with sticky Table of Contents, reading time, author metadata, social sharing, and internal links.

---

## Project Folder Structure

```text
├── api/
│   └── index.js                # Vercel serverless function entry point
├── public/
│   ├── css/
│   │   └── app.css             # Compiled & minified Tailwind CSS
│   ├── images/
│   │   ├── hero-tech.jpg       # Bespoke VSH hero banner (tech)
│   │   ├── hero-fashion.jpg    # Bespoke VSH hero banner (fashion)
│   │   ├── hero-home.jpg       # Bespoke VSH hero banner (smart home)
│   │   └── blog-ai-shopping.jpg# Bespoke VSH blog artwork
│   ├── js/
│   │   ├── core.js             # Shared helpers, logo SVG, cards, state, theme
│   │   ├── views-home.js       # Homepage (13 sections, carousel, countdown)
│   │   ├── views-catalog.js    # Categories, listing/filters, PDP, Compare
│   │   ├── views-shop.js       # Auth, Cart, Wishlist, Checkout, Profile, Orders
│   │   ├── views-content.js    # Blogs, About, Contact, FAQs, Policies, 404
│   │   ├── app.js              # Storefront SPA router, search, cart drawer
│   │   └── admin.js            # Complete Admin Console (13 modules)
│   ├── admin.html              # Admin Portal HTML shell
│   ├── favicon.svg             # Original VSH vector favicon
│   ├── index.html              # Storefront shell with SSR SEO injection slot
│   └── manifest.json           # Web app manifest
├── scripts/
│   ├── verify-images.js        # Verifies all Unsplash CDN URLs return HTTP 200
│   └── test-suite.js           # Automated API, auth, RBAC, DB & SEO test suite
├── server/
│   ├── db/
│   │   ├── index.js            # Unified @libsql/client adapter (SQLite + Turso)
│   │   ├── migrate.js          # Schema + indexes (27 tables)
│   │   ├── seed-data.js        # 19 categories, 323 products, 3 blogs, settings
│   │   ├── seed.js             # Idempotent seeder
│   │   └── reset.js            # Safe database reset & re-seed script
│   ├── middleware/
│   │   └── auth.js             # DB sessions, HttpOnly cookies, RBAC, CSRF check
│   ├── routes/
│   │   ├── auth.js             # Customer auth, profile, addresses, password reset
│   │   ├── catalog.js          # Home, categories, products, search, blogs, contact
│   │   ├── shop.js             # Cart, wishlist, coupons, checkout, orders
│   │   ├── admin.js            # Admin auth, dashboard analytics, full CRUD
│   │   └── seo.js              # /sitemap.xml, /robots.txt, SSR meta & JSON-LD
│   ├── utils/
│   │   ├── security.js         # bcrypt, HMAC cookies, slugify, HTML escaping
│   │   ├── validators.js       # Zod validation schemas
│   │   └── storage.js          # Image upload (Vercel Blob / Cloudinary / fallback)
│   ├── app.js                  # Express app configuration & security headers
│   └── index.js                # Local dev server entry point
├── src/
│   └── input.css               # Tailwind source & design tokens
├── .env.example                # Environment variable template
├── package.json
├── tailwind.config.js
└── vercel.json                 # Vercel deployment & rewrites config
```

---

## Local Installation & Setup

### Prerequisites
- Node.js `>= 18` (tested on Node `24.21.0`)
- npm

### Steps
```bash
# 1. Install dependencies
npm install

# 2. Create local environment file
cp .env.example .env

# 3. Migrate schema & seed 19 categories, 323 products, 3 blogs, coupons & orders
npm run db:setup

# 4. Build Tailwind CSS
npm run build

# 5. Start local server
npm run dev
```

Open:
- Storefront: `http://localhost:3000`
- Admin Console: `http://localhost:3000/admin`
- Sitemap: `http://localhost:3000/sitemap.xml`
- Health Check: `http://localhost:3000/api/health`

### Database Reset Guide
To wipe and recreate the database cleanly with fresh seed data:
```bash
npm run db:reset
```
> **Note:** On local SQLite (`file:./data/vsh.db`), this deletes and rebuilds the SQLite file. On remote Turso/libSQL, it drops and recreates all tables before re-seeding.

---

## Default Seeded Credentials

### Administrator (`/admin`)
- **Email:** Set via `ADMIN_EMAIL` (local dev seed default: `admin@gmail.com`)
- **Initial Password:** Set via `ADMIN_PASSWORD` before running `npm run db:seed` (in production, `ADMIN_PASSWORD` is strictly required with no fallback). For local dev only, `seed.js` falls back to the initial setup password if unset.
- **Security Policy:** The admin account is seeded with `must_change_password = 1`. After first login, the server **blocks all admin dashboard APIs** until you rotate the password.

### Sample Customer Account
- **Email:** `aarav.mehta@example.in`
- **Password:** `Customer@123`

### Active Sample Coupon Codes
- `VSHWELCOME` — 10% off (min ₹999, cap ₹2,000)
- `FLASH20` — 20% off (min ₹4,999, cap ₹4,500)
- `TECH1500` — ₹1,500 off (min ₹19,999)
- `STYLE15` — 15% off (min ₹2,499, cap ₹2,500)
- `SAVE500` — ₹500 off (min ₹2,999)

---

## Environment Variables

| Variable | Required in Prod | Description |
|---|---|---|
| `NODE_ENV` | Yes | Set to `production` on Vercel |
| `SITE_URL` | Yes | Full canonical domain, e.g. `https://vsh.vercel.app` |
| `SESSION_SECRET` | Yes | 64-char random hex string for HMAC-signing session cookies |
| `DATABASE_URL` | Yes | Turso URL (`libsql://your-db.turso.io`). Local dev uses `file:./data/vsh.db` |
| `TURSO_AUTH_TOKEN` | Yes (with Turso) | Auth token from Turso CLI/dashboard |
| `ALLOWED_ORIGINS` | Yes | Comma-separated allowed CORS/CSRF origins |
| `ADMIN_EMAIL` | Seed only | Initial admin email (`admin@gmail.com`) |
| `ADMIN_PASSWORD` | Seed only | Strong initial admin password (required when `NODE_ENV=production`) |
| `BLOB_READ_WRITE_TOKEN` | Optional | Vercel Blob token for persistent admin image uploads |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Optional | Alternative Cloudinary upload provider |
| `RAZORPAY_KEY_ID` / `KEY_SECRET` | Optional | Reserved for future online payment activation |

---

## One-Click Deployment on Render.com (Zero Turso Required)

This repository includes a ready-to-use [`render.yaml`](render.yaml) Blueprint. On startup, [`server/index.js`](server/index.js) automatically binds to `0.0.0.0:$PORT`, runs database migrations, and seeds all **19 categories, 323 products, 3 blogs, banners, coupons, and sample orders** if the database is empty.

1. Go to **https://dashboard.render.com** → **New +** → **Blueprint** (or **Web Service**).
2. Connect your GitHub repository: `Vedant120806/VSH-TOSSCART` (`main` branch).
3. Render automatically detects `render.yaml`:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add your `ADMIN_PASSWORD` environment variable in Render (or leave blank on first boot to let VSH generate a one-time random password printed once in Render's Logs tab).
5. Click **Create Web Service** — your storefront and `/admin` console go live automatically!

> **Persistence Tip:** On Render's **Free** tier, local SQLite files (`./data/vsh.db`) reset on redeploy/restart (catalog auto-re-seeds immediately). To keep customer accounts and orders permanently across restarts, either attach a **Render Persistent Disk** mounted at `/data` (setting `DATABASE_URL=file:/data/vsh.db`) or set a remote **Turso** `DATABASE_URL` + `TURSO_AUTH_TOKEN`.

---

## Production Deployment on Vercel

1. **Create a Persistent Turso (libSQL) Database:**
   ```bash
   turso db create vsh-marketplace
   turso db show vsh-marketplace --url
   turso db tokens create vsh-marketplace
   ```
2. **Run Migrations & Seed Against Turso:**
   ```bash
   DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." ADMIN_PASSWORD="YourStrongInitialPassword1!" npm run db:setup
   ```
3. **Deploy to Vercel:**
   - Import this repository into Vercel.
   - Framework Preset: **Other** (`vercel.json` configures `buildCommand: "npm run build"`, `outputDirectory: "public"`, and routes `/api/*`, `/sitemap.xml`, `/robots.txt`, `/admin*`, and SSR pages to `api/index.js`).
   - Add all required Environment Variables listed above in **Vercel Project Settings → Environment Variables**.
   - Click **Deploy**.
4. **First Production Login:**
   - Visit `https://your-domain.vercel.app/admin`, log in with your seeded admin credentials, and immediately set a new strong password when prompted.
5. **Search Engine Setup:**
   - Update `seo_canonical_base` inside **Admin → SEO Manager** to your live HTTPS domain.
   - Submit `https://your-domain.vercel.app/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

---

## Database Schema (Core Tables)

1. `users` · 2. `admins` · 3. `sessions` · 4. `password_reset_tokens` · 5. `addresses` · 6. `categories` · 7. `products` · 8. `product_images` · 9. `product_specifications` · 10. `carts` · 11. `cart_items` · 12. `wishlists` · 13. `wishlist_items` · 14. `orders` · 15. `order_items` · 16. `payments` · 17. `coupons` · 18. `discounts` · 19. `reviews` · 20. `blog_categories` · 21. `blogs` · 22. `inventory_logs` · 23. `homepage_banners` · 24. `newsletter_subscribers` · 25. `website_settings` · 26. `search_queries` · 27. `contact_messages`.

---

## Running Automated Tests

```bash
npm test
```
The suite boots the Express app in-process and verifies: health check, catalogue counts (323 products / 19 categories), search/filter/sorting, SEO endpoints & JSON-LD injection, customer registration/validation/login/logout, cart/wishlist/coupon/checkout/order tracking/cancel lifecycle, admin RBAC blocking unauthenticated & customer tokens, admin login + `PASSWORD_CHANGE_REQUIRED` gate, dashboard analytics, and security headers.
