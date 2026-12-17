# Pro Nutrition

A full-stack sports nutrition e-commerce application built with **React 19**, **Vite 8**, **Node.js**, **Express 5**, and **MongoDB / Mongoose 9**.

> **Note:** Pro Nutrition is an academic full-stack demonstration storefront with simulated Cash on Delivery (COD) checkout and development-mode password-reset OTP handling (unless an external SMTP relay is configured).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19 (`^19.2.8`), Vite 8 (`^8.2.2`), Vanilla CSS3 with light/dark theme tokens (`Barlow Condensed` + `Manrope`) |
| **Backend** | Node.js (ESM), Express 5 (`^5.2.1`), Helmet, CORS, `express-rate-limit` |
| **Database** | MongoDB + Mongoose 9 (`^9.10.3`) |
| **Authentication** | Dual-token JWT architecture via `jose` (`^6.2.17`): 15-minute `HttpOnly` access JWT + 7-day rotating opaque refresh token (SHA-256 hashed in MongoDB) |
| **Password Hashing** | Argon2id (`argon2 ^0.45.1`) |
| **CSRF Protection** | Signed HMAC-SHA256 double-submit cookie (`XSRF-TOKEN` cookie + `x-csrf-token` header) |
| **Linting** | `oxlint` (`^1.79.0`) |

---

## Key Features

- **Product Catalog & Discovery:** 8 curated sports nutrition products across 6 categories, multi-flavor variant selection, live search modal, category filtering, sorting, and Quick View modal.
- **Dual Theme Support:** Neutral ivory light mode and true-black/charcoal dark mode (`data-theme` attribute) with matching hero campaign posters.
- **JWT Cookie Authentication:** Registration, login, silent access-token refresh with rotation and reuse detection, ordinary logout, logout across all devices (`logout-all`), and token revocation (`RevokedToken` JTI blocklist + `tokenVersion`).
- **Password Recovery Flow:** Forgot-password OTP generation (`PasswordResetOtp`), OTP verification, and password reset with anti-enumeration safeguards.
- **Cart & Wishlist Persistence:** Guest cart/wishlist state synced and idempotently merged into MongoDB (`Cart`, `CartMerge`, `Wishlist`) upon login.
- **Express COD Checkout:** Server-authoritative pricing, atomic variant stock validation via MongoDB `$elemMatch` + `$inc`, request idempotency (`OrderIdempotency`), saved shipping addresses, order history, and order cancellation with inventory restocking.
- **Verified Customer Reviews:** Purchase-eligibility checks, one-review-per-user constraints, aggregate rating recalculation, and verified-buyer status synchronization on order cancellation.

---

## Project Structure

```text
a-pro-nutrition/
├── backend/
│   ├── config/          # MongoDB connection & JWT/cookie config
│   ├── controllers/     # Auth, catalog, cart, wishlist, order, review, user handlers
│   ├── middleware/      # JWT auth, CSRF verification, rate limiters, validation, error handler
│   ├── models/          # 11 Mongoose schemas (User, Product, Cart, Wishlist, Order, RefreshToken, etc.)
│   ├── routes/          # Express 5 API routers mounted under /api/v1/*
│   ├── services/        # JWT/hash token service & Nodemailer email service
│   ├── .env.example     # Backend environment variable template
│   ├── package.json
│   └── server.js        # Express application entry point
├── docs/
│   └── viva/            # Architecture handbook, API reference & Postman collection
├── public/
│   ├── branding/        # Light/dark SVG logos and icon
│   └── images/          # Dual-theme hero posters and product photography
├── src/
│   ├── components/      # 21 React UI components (Hero, Catalog, Drawers, Modals, Forms)
│   ├── context/         # AuthContext, CartContext, WishlistContext
│   ├── data/            # Fallback catalog metadata
│   ├── services/        # Fetch API clients with credential & CSRF handling
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example         # Frontend environment variable template
├── index.html
├── package.json
└── vite.config.js
```

---

## Prerequisites

- **Node.js** (v20+ recommended; project runs natively with ES modules)
- **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/pronutrition`) or a valid MongoDB connection URI

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/parth15062004/Pro-Nutrition.git
cd Pro-Nutrition
```

### 2. Install Dependencies

Install frontend dependencies from the project root, and backend dependencies inside `backend/`:

```bash
npm install
cd backend
npm install
cd ..
```

### 3. Configure Environment Variables

Create the local environment files from the provided examples:

```bash
# Root frontend .env
cp .env.example .env

# Backend .env
cp backend/.env.example backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item backend\.env.example backend\.env
```

**Frontend `.env`:**
```env
VITE_API_URL=http://localhost:5000/api/v1
```

**Backend `backend/.env`:**
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/pronutrition
SESSION_SECRET=replace_with_a_long_random_secret

# Optional dedicated JWT / CSRF secrets (falls back to SESSION_SECRET in development)
# JWT_ACCESS_SECRET=replace_with_32+_char_secret
# CSRF_SECRET=replace_with_32+_char_secret
# JWT_RESET_SECRET=replace_with_32+_char_secret
```

> **Production Note:** `validateAuthConfig()` in `backend/config/jwtConfig.js` requires explicit high-entropy secrets (`>= 32` characters) when `NODE_ENV=production` and rejects default fallback keys.

### 4. Run the Application in Development

Open two terminals:

**Terminal 1 — Start the Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Start the Frontend Dev Server (`http://localhost:5173`):**
```bash
npm run dev
```

---

## Available Scripts

### Frontend (root `package.json`)
| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `5173` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run lint` | Run `oxlint` across frontend source files |
| `npm run preview` | Preview the built production bundle locally |

### Backend (`backend/package.json`)
| Command | Description |
| :--- | :--- |
| `npm start` | Start Express server (`node server.js`) on port `5000` |
| `npm run dev` | Start Express server with file watching (`node --watch server.js`) |

---

## API Overview (`/api/v1`)

| Prefix | Router | Key Capabilities |
| :--- | :--- | :--- |
| `/api/v1/auth` | `authRoutes.js` | `GET /csrf-token`, `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `POST /logout-all`, `GET /me`, `PATCH /profile`, password recovery (`/forgot-password`, `/verify-otp`, `/reset-password`) |
| `/api/v1/products` | `productRoutes.js` | `GET /`, `GET /:slug`, nested review routes (`/:slug/reviews`) |
| `/api/v1/cart` | `cartRoutes.js` | `GET /`, `POST /items`, `PATCH /items`, `DELETE /items`, `DELETE /`, `POST /merge` |
| `/api/v1/wishlist` | `wishlistRoutes.js` | `GET /`, `POST /items`, `DELETE /items`, `POST /merge` |
| `/api/v1/orders` | `orderRoutes.js` | `POST /` (COD checkout), `GET /me`, `GET /:orderNumber`, `PATCH /:orderNumber/cancel` |
| `/api/v1/user` | `userRoutes.js` | Profile (`GET /profile`, `PATCH /profile`) & saved addresses (`GET/POST /addresses`, `PATCH/DELETE /addresses/:addressId`, `PATCH /addresses/:addressId/default`) |

Full endpoint schemas, request/response examples, and a ready-to-import Postman collection are available in [`docs/viva/`](./docs/viva/00_START_HERE.md).
