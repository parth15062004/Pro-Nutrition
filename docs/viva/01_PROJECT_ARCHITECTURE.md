# Pro Nutrition — Project Architecture & Complete Source Inventory
## 01. Full-Stack Architecture, File Inventory & Dependency Map

---

### 1. High-Level Full-Stack System Architecture

Pro Nutrition is an enterprise-grade full-stack e-commerce web application engineered with modern JavaScript standards. It uses client-side rendering (CSR) with React 19 served via Vite 8, communicating over asynchronous HTTP/REST with a Node.js Express 5 API, backed by a persistent MongoDB NoSQL database managed through Mongoose 9.

```mermaid
flowchart TB
    subgraph Client["CLIENT TIER: Browser / Vite SPA (Port 5173)"]
        direction TB
        UI["React 19 Component Hierarchy<br/>(Navbar, Hero, Catalog, Modals, Drawers)"]
        CTX["React Context Layer<br/>(AuthContext, CartContext, WishlistContext)"]
        SVC["Frontend API Services Layer<br/>(authService, cartService, orderService, etc.)"]
        STORE["Browser Storage & Cookies<br/>(localStorage: apro_theme, apro_cart, apro_wishlist<br/>Cookies: XSRF-TOKEN)"]
        
        UI --> CTX
        CTX --> SVC
        CTX -. Local Fallback .-> STORE
        SVC -. Read XSRF Cookie .-> STORE
    end

    subgraph Network["COMMUNICATION LAYER: HTTP / CORS / REST"]
        direction TB
        REQ["Credentials: include (same-site/cross-origin)<br/>Headers: Content-Type: application/json<br/>x-csrf-token, x-idempotency-key, Authorization"]
        COOKIES["Secure Transport Cookies<br/>pronutrition.access (HttpOnly, 15m)<br/>pronutrition.refresh (HttpOnly, /api/v1/auth, 7d)<br/>XSRF-TOKEN (Readable, 7d)"]
    end

    subgraph Server["APPLICATION TIER: Node.js Express 5 Backend (Port 5000)"]
        direction TB
        SRV["server.js: Entry Point & Pipeline Orchestrator"]
        MW["Middleware Pipeline<br/>(Helmet, CORS, JSON Parser, Cookie Parser, initCsrf, ErrorHandler)"]
        ROUTES["Express 5 Router Hierarchy<br/>(/api/v1/auth, /products, /cart, /wishlist, /orders, /user)"]
        CTRL["Controllers (Async Business Logic)<br/>(authController, productController, orderController, etc.)"]
        SEC["Security & Cryptographic Services<br/>(tokenService: jose HS256, argon2id, emailService)"]
        
        SRV --> MW --> ROUTES --> CTRL
        CTRL <--> SEC
    end

    subgraph Database["DATA PERSISTENCE TIER: MongoDB (Port 27017)"]
        direction TB
        MDB[("MongoDB Instance: pronutrition")]
        COLL["Collections:<br/>• users<br/>• products<br/>• carts<br/>• cart_merges<br/>• wishlists<br/>• orders<br/>• order_idempotencies<br/>• reviews<br/>• refresh_tokens<br/>• revoked_tokens<br/>• password_reset_otps"]
        MDB --- COLL
    end

    Client --> Network --> Server
    CTRL <--> Database
```

---

### 2. Complete Project File Inventory

Every source file in the project has been verified. The table below lists each file's exact relative path, line count, architectural purpose, primary exports/imports, callers, and lifecycle status.

#### 2.1 Root Configuration & Build Files

| Relative Path | Lines | Purpose | Key Exports / Config | Dependencies / Imports | Callers / Consumers | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| `package.json` | 23 | Frontend npm dependencies and build scripts | Scripts: `dev`, `build`, `lint`, `preview` | `react ^19.2.8`, `react-dom`, `vite ^8.2.2`, `oxlint` | Node package manager | **ACTIVE** |
| `vite.config.js` | 13 | Vite bundler configuration | Default Vite config with `@vitejs/plugin-react` | `vite`, `@vitejs/plugin-react` | Vite CLI | **ACTIVE** |
| `index.html` | 27 | Single Page Application HTML5 root template | `<div id="root"></div>`, Font links (Barlow Condensed, Manrope) | Google Fonts CDN | Browser entry point | **ACTIVE** |
| `.oxlintrc.json` | 13 | Rust-based linter rules for fast syntax & hook checking | Config rules | oxlint CLI | `npm run lint` | **ACTIVE** |
| `.env.example` | 4 | Frontend environment variable template | `VITE_API_URL` | None | Developer reference | **ACTIVE** |

---

#### 2.2 React Frontend Entry Point & Contexts (`src/`)

| Relative Path | Lines | Purpose | Key Exports | Key Imports / Dependencies | Rendered / Called By | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| `src/main.jsx` | 13 | Client application mounting | None (root execution) | `react`, `react-dom/client`, `App.jsx`, `AuthContext.jsx`, `index.css` | `index.html` | **ACTIVE** |
| `src/App.jsx` | 393 | Core root component, theme manager & modal conductor | `default App`, `AppContent` | `react`, all components, contexts, `productService`, `App.css` | `src/main.jsx` | **ACTIVE** |
| `src/context/AuthContext.jsx` | 174 | Authentication state provider & session sync | `AuthProvider`, `useAuth` | `react`, `authService.js` | `src/main.jsx`, consumed across all UI | **ACTIVE** |
| `src/context/CartContext.jsx` | 436 | Shopping cart state provider & guest/auth merging | `CartProvider`, `useCart` | `react`, `cartService.js`, `AuthContext.jsx` | `src/App.jsx`, consumed across all UI | **ACTIVE** |
| `src/context/WishlistContext.jsx` | 297 | Wishlist state provider & guest/auth merging | `WishlistProvider`, `useWishlist` | `react`, `wishlistService.js`, `AuthContext.jsx` | `src/App.jsx`, consumed across all UI | **ACTIVE** |
| `src/index.css` | 334 | CSS Reset, font definitions & design system tokens | Global CSS variables | Barlow Condensed, Manrope | `src/main.jsx` | **ACTIVE** |
| `src/App.css` | 5418 | Full application stylesheet (Dual-theme, forms, modals) | Component utility classes & layouts | Custom CSS properties | `src/App.jsx` | **ACTIVE** |
| `src/data/products.js` | 49 | Category constants & fallback metadata | `CATEGORIES`, `CATEGORY_LABELS` | None | `App.jsx`, `CategorySection.jsx`, `ProductCatalog.jsx` | **ACTIVE** |

---

#### 2.3 React UI Components (`src/components/`)

| Component File | Lines | Purpose | State / Props Highlights | Contexts Consumed | Rendered By | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| `Navbar.jsx` | 378 | Header navigation, theme toggle, badges & search trigger | Props: `onOpenCart`, `onOpenWishlist`, `onOpenSearch`, `onOpenAuth`, `onOpenAccount` | `useAuth`, `useCart`, `useWishlist` | `App.jsx` | **ACTIVE** |
| `Hero.jsx` | 81 | Brand campaign hero section with dual-theme posters | Props: `onShopNow`, `onExplore`, `theme` | None | `App.jsx` | **ACTIVE** |
| `CategorySection.jsx` | 101 | Category browser cards with photographs | Props: `onSelectCategory` | None | `App.jsx` | **ACTIVE** |
| `Bestsellers.jsx` | 58 | Curated popular product showcase carousel/grid | Props: `products`, `onSelectProduct`, `onAddToCart` | None | `App.jsx` | **ACTIVE** |
| `ProductCatalog.jsx` | 182 | Main searchable/filterable product catalog grid | Props: `products`, `selectedCategory`, `searchQuery`, `sortBy`, etc. | None | `App.jsx` | **ACTIVE** |
| `ProductCard.jsx` | 122 | Individual product card with price, tags & actions | Props: `product`, `onQuickView`, `onAddToCart` | `useWishlist` | `ProductCatalog`, `Bestsellers` | **ACTIVE** |
| `ProductImage.jsx` | 100 | Photographic asset renderer with WebP fallback & SVG packaging fallback | Props: `product`, `alt`, `className` | None | `ProductCard`, `ProductModal`, `CartDrawer` | **ACTIVE** |
| `ProductVisual.jsx` | 275 | Algorithmic CSS/SVG supplement packaging bottle/tub visualizer | Props: `visual`, `className` | None | `ProductImage.jsx` (fallback) | **ACTIVE** |
| `ProductModal.jsx` | 762 | Detailed product view, variant selector, reviews & write review | Props: `product`, `isOpen`, `onClose`, `onAddToCart` | `useAuth`, `useWishlist` | `App.jsx` | **ACTIVE** |
| `ProteinFinder.jsx` | 134 | Interactive fitness quiz helping customers pick supplements | Props: `products`, `onSelectProduct` | None | `App.jsx` | **ACTIVE** |
| `AboutSection.jsx` | 63 | Brand story, editorial commitment & purity standards | None | None | `App.jsx` | **ACTIVE** |
| `TrustFeatures.jsx` | 51 | 4 Trust badges (Lab Tested, Free Shipping, Fast Dispatch, Guaranteed) | None | None | `App.jsx` | **ACTIVE** |
| `PromoBanner.jsx` | 31 | Top marquee announcement strip | None | None | `App.jsx` | **ACTIVE** |
| `Footer.jsx` | 156 | Site footer, sitemap links, legal info & newsletter form | None | None | `App.jsx` | **ACTIVE** |
| `Toast.jsx` | 42 | Floating non-intrusive action feedback banner | Props: `toast`, `onClose` | None | `App.jsx` | **ACTIVE** |
| `CartDrawer.jsx` | 209 | Slide-out cart panel with quantity controls & checkout CTA | Props: `isOpen`, `onClose`, `onCheckout` | `useCart`, `useAuth` | `App.jsx` | **ACTIVE** |
| `WishlistDrawer.jsx` | 132 | Slide-out wishlist panel with move-to-cart actions | Props: `isOpen`, `onClose`, `onAddToCart` | `useWishlist` | `App.jsx` | **ACTIVE** |
| `SearchModal.jsx` | 171 | Real-time predictive search dialog with instant previews | Props: `isOpen`, `onClose`, `products`, `onSelectProduct` | None | `App.jsx` | **ACTIVE** |
| `AuthModal.jsx` | 814 | Unified authentication modal (Login, Register, OTP, Reset) | Props: `isOpen`, `onClose`, `initialView`, `onShowToast` | `useAuth` | `App.jsx` | **ACTIVE** |
| `CheckoutModal.jsx` | 810 | Multi-step Cash on Delivery checkout modal with address selection | Props: `isOpen`, `onClose`, `onOpenAuth`, `onShowToast` | `useAuth`, `useCart` | `App.jsx` | **ACTIVE** |
| `AccountModal.jsx` | 1045 | Customer dashboard (Profile edit, Saved addresses, Order history, Cancel) | Props: `isOpen`, `onClose`, `initialTab`, `onShowToast` | `useAuth` | `App.jsx` | **ACTIVE** |

---

#### 2.4 Frontend API Client Services (`src/services/`)

| Service File | Lines | Purpose | Key API Methods | Underlying Routes Called | Callers | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| `authService.js` | 401 | JWT session calls, CSRF retrieval, login/register/refresh/logout | `login`, `register`, `getMe`, `refreshToken`, `logout`, `logoutAll`, `forgotPassword`, `verifyOtp`, `resetPassword`, `getCsrfToken` | `/api/v1/auth/*` | `AuthContext`, `AccountModal`, `AuthModal` | **ACTIVE** |
| `productService.js` | 83 | Catalog retrieval and filtering | `fetchProducts`, `fetchProductBySlug` | `/api/v1/products`, `/api/v1/products/:slug` | `App.jsx`, `ProductModal.jsx` | **ACTIVE** |
| `cartService.js` | 351 | Cart synchronization and server operations | `getCart`, `addToCart`, `updateCartItemQuantity`, `removeCartItem`, `clearCart`, `mergeCart` | `/api/v1/cart/*` | `CartContext.jsx` | **ACTIVE** |
| `wishlistService.js` | 267 | Wishlist synchronization and server operations | `getWishlist`, `addToWishlist`, `removeFromWishlist`, `mergeWishlist` | `/api/v1/wishlist/*` | `WishlistContext.jsx` | **ACTIVE** |
| `orderService.js` | 162 | COD order creation, idempotency headers, order history & cancellation | `createCodOrder`, `getMyOrders`, `getOrderByNumber`, `cancelOrder` | `/api/v1/orders/*` | `CheckoutModal`, `AccountModal` | **ACTIVE** |
| `userService.js` | 171 | Profile editing and saved address management | `getProfile`, `updateProfile`, `getAddresses`, `addAddress`, `updateAddress`, `deleteAddress`, `setDefaultAddress` | `/api/v1/user/*` | `AccountModal.jsx` | **ACTIVE** |
| `reviewService.js` | 177 | Product reviews, verification checks & rating queries | `getProductReviews`, `checkReviewEligibility`, `createReview`, `updateReview`, `deleteReview` | `/api/v1/products/:slug/reviews/*` | `ProductModal.jsx` | **ACTIVE** |

---

#### 2.5 Backend Server, Configuration & Middleware (`backend/`)

| Relative Path | Lines | Purpose | Key Functions / Exports | Imports / Dependencies | Callers / Flow | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| `backend/server.js` | 110 | Express application lifecycle, middleware mounting & server start | `app` | `express`, `helmet`, `cors`, `cookie-parser`, `db.js`, routes | Entry point (`npm start`) | **ACTIVE** |
| `backend/package.json` | 39 | Backend npm configuration & test runners | Scripts: `start`, `dev`, `test:*` | `express ^5.2.1`, `mongoose ^9.10.3`, `jose ^6.2.17`, `argon2 ^0.45.1` | Node / npm | **ACTIVE** |
| `backend/config/db.js` | 14 | Mongoose database connection lifecycle | `default connectDB` | `mongoose`, `dotenv` | `server.js` | **ACTIVE** |
| `backend/config/jwtConfig.js` | 145 | Secrets, token lifetimes, cookie options & startup security validation | `ACCESS_COOKIE_NAME`, `getAccessCookieOptions`, `validateAuthConfig`, etc. | `dotenv` | `server.js`, `authController`, `csrf`, `auth` | **ACTIVE** |
| `backend/middleware/auth.js` | 105 | JWT access token verification middleware | `requireAuth`, `optionalAuth` | `tokenService.js`, `User.js`, `jwtConfig.js` | Mounted across protected routes | **ACTIVE** |
| `backend/middleware/csrf.js` | 261 | Double-submit CSRF generation & verification | `initCsrf`, `verifyCsrf`, `generateCsrfToken` | `crypto`, `jwtConfig.js`, `tokenService.js` | `server.js` (initCsrf), stateful routes | **ACTIVE** |
| `backend/middleware/errorHandler.js` | 45 | Centralized Express 5 error handling | `errorHandler` | None | `server.js` (terminal middleware) | **ACTIVE** |
| `backend/middleware/rateLimiter.js` | 38 | IP-based request throttling against brute force | `authLimiter`, `forgotPasswordLimiter`, `verifyOtpLimiter` | `express-rate-limit` | `authRoutes.js` | **ACTIVE** |
| `backend/middleware/validation.js` | 147 | Request body validation middleware for auth routes | `validateRegister`, `validateLogin`, `validateForgotPassword`, etc. | None (pure JS validation) | `authRoutes.js` | **ACTIVE** |
| `backend/services/tokenService.js` | 172 | Cryptographic JWT signing/verification with `jose` & random tokens | `generateAccessToken`, `verifyAccessToken`, `generateRefreshToken`, `hashToken` | `jose`, `crypto`, `RevokedToken.js` | `authController`, `auth.js`, `csrf.js` | **ACTIVE** |
| `backend/services/emailService.js` | 71 | Transporter mock/Nodemailer for OTP emails | `sendPasswordResetOtpEmail` | `nodemailer` | `authController.js` | **ACTIVE** |

---

#### 2.6 Backend Routes & Controllers (`backend/routes/`, `backend/controllers/`)

| Route File | Lines | Controller File | Lines | Subsystem Covered |
| :--- | :---: | :--- | :---: | :--- |
| `routes/authRoutes.js` | 59 | `controllers/authController.js` | 714 | Registration, login, JWT refresh, logout, profile update, OTP password reset |
| `routes/productRoutes.js` | 16 | `controllers/productController.js` | 130 | Catalog listing, category/sort filtering, single product retrieval |
| `routes/reviewRoutes.js` | 31 | `controllers/reviewController.js` | 515 | Product reviews, rating aggregation, eligibility verification |
| `routes/cartRoutes.js` | 28 | `controllers/cartController.js` | 700 | Server cart CRUD, quantity changes, clearing, guest merge |
| `routes/wishlistRoutes.js` | 24 | `controllers/wishlistController.js` | 208 | Server wishlist toggle, retrieval, guest merge |
| `routes/orderRoutes.js` | 46 | `controllers/orderController.js` | 770 | Cash on Delivery checkout, idempotency checks, inventory deduction & cancel |
| `routes/userRoutes.js` | 32 | `controllers/userController.js` | 498 | Profile fetch/update, saved multi-address management (CRUD + default) |

---

#### 2.7 Mongoose 9 Models (`backend/models/`)

| Model File | Lines | Mongoose Model | Database Collection | Primary Responsibility |
| :--- | :---: | :--- | :--- | :--- |
| `models/User.js` | 143 | `User` | `users` | Customer accounts, Argon2id password hash, role, tokenVersion, address subdocuments |
| `models/Product.js` | 286 | `Product` | `products` | Catalog items, multi-flavor variants, pricing, stock, visual configs, nutrition facts |
| `models/Cart.js` | 58 | `Cart` | `carts` | User shopping cart items (referencing Product and variant SKU) |
| `models/CartMerge.js` | 45 | `CartMerge` | `cart_merges` | Concurrency lock and deduplication tracking for guest-to-account cart merges |
| `models/Wishlist.js` | 26 | `Wishlist` | `wishlists` | User saved wishlist items (referencing Product ObjectIds) |
| `models/Order.js` | 211 | `Order` | `orders` | Completed orders, snapshot items, pricing, COD status, orderNumber, idempotencyKey |
| `models/OrderIdempotency.js` | 64 | `OrderIdempotency` | `order_idempotencies` | In-progress checkout leases and payload fingerprint hashes with 24h TTL |
| `models/Review.js` | 67 | `Review` | `reviews` | Customer ratings and written reviews with verified purchase flag |
| `models/RefreshToken.js` | 62 | `RefreshToken` | `refresh_tokens` | SHA-256 hashed refresh tokens, token family identifier, rotation timestamps, TTL index |
| `models/RevokedToken.js` | 30 | `RevokedToken` | `revoked_tokens` | Blacklisted access token JTIs from single-device logouts with expiration TTL index |
| `models/PasswordResetOtp.js` | 41 | `PasswordResetOtp` | `password_reset_otps` | Argon2id hashed 6-digit OTPs, attempt counters, and 10-minute TTL index |

---

#### 2.8 Backend Automated Test & Utility Scripts (`backend/scripts/`)

| Script File | Lines | Primary Purpose | Database Safety / Guard |
| :--- | :---: | :--- | :--- |
| `seedProducts.js` | 371 | Seeds the 8 baseline sports nutrition catalog products | **DESTRUCTIVE:** Overwrites catalog. **DO NOT RUN DURING VIVA AUDIT!** |
| `testProductApi.js` | 210 | Tests GET `/api/v1/products` and single product query | Non-destructive (Read-only catalog assertions) |
| `testAuthFlow.js` | 343 | Tests user registration, login, profile, and logout | Creates isolated test customer |
| `testJwtAuth.js` | 783 | Exhaustive JWT security test suite (rotation, revocation, grace window) | Creates isolated test accounts, tests edge cases |
| `testCartApi.js` | 735 | Tests cart additions, updates, removals, and merges | Uses temporary user accounts |
| `testFrontendCartIntegration.js` | 463 | Simulates frontend CartContext lifecycle against Express | Uses temporary session credentials |
| `testWishlistApi.js` | 394 | Tests wishlist additions, duplicates, removals, and merges | Uses temporary user accounts |
| `testFrontendWishlistIntegration.js`| 454 | Simulates frontend WishlistContext lifecycle against Express | Uses temporary session credentials |
| `testOrderApi.js` | 839 | Tests COD ordering, idempotency, and cancellation | Decrements/restores test variant stock |
| `testFrontendCheckoutIntegration.js`| 531 | Simulates CheckoutModal customer journey end-to-end | Validates full checkout lifecycle |
| `testAccountAndOrders.js` | 694 | Tests customer dashboard, order history, address CRUD | Tests user account endpoints |
| `testReviewApi.js` | 697 | Tests verified review eligibility, ratings calculation, update/delete | Validates review integrity |
| `testFrontendReviewIntegration.js` | 326 | Simulates ProductModal review submission and live updates | Tests UI review flow |

---

### 3. Public Assets & Photography

The application features professional desktop photography and vector branding located in `public/`:

- **Hero Campaign Imagery:**
  - `public/images/hero/pronutrition-hero-light.webp` & `.jpg` (Ivory daytime editorial poster)
  - `public/images/hero/pronutrition-hero-dark.webp` & `.jpg` (Charcoal cinematic night poster)
  - `public/images/hero/pronutrition-hero.webp` & `.jpg` (Default campaign banner)
- **Product Photography (8 Products in WebP + JPEG):**
  - `public/images/products/whey-protein-chocolate` (`.webp`, `.jpg`)
  - `public/images/products/whey-protein-vanilla` (`.webp`, `.jpg`)
  - `public/images/products/whey-isolate-salted-caramel` (`.webp`, `.jpg`)
  - `public/images/products/creatine-unflavoured` (`.webp`, `.jpg`)
  - `public/images/products/pre-workout-berry` (`.webp`, `.jpg`)
  - `public/images/products/mass-gainer-chocolate` (`.webp`, `.jpg`)
  - `public/images/products/plant-protein-cocoa` (`.webp`, `.jpg`)
  - `public/images/products/daily-vitamins` (`.webp`, `.jpg`)
- **Branding Vectors:**
  - `public/branding/pronutrition-logo-light.svg` (Dark typography for light ivory theme)
  - `public/branding/pronutrition-logo-dark.svg` (White typography for dark charcoal theme)
  - `public/branding/pronutrition-icon.svg` (Brand crest symbol)
  - `public/icons.svg` (SVG icon sprite sheet)
  - `public/favicon.svg` (Browser tab icon)

---

### 4. Legacy vs Active Code Verification

During the source-code audit, special attention was paid to legacy artifacts from earlier iterations:
- **Express-Session / Connect-Mongo:** Both dependencies were **completely removed** from `backend/package.json` and `backend/server.js`. There are zero session cookies or server-side express sessions mounted.
- **`src/data/products.js`:** Still retained for category constants (`CATEGORIES`, `CATEGORY_LABELS`), but catalog products are **never loaded statically**; they are loaded dynamically via `fetchProducts()` from MongoDB.
- **Product Stock Assumptions:** Earlier tests assumed static stock of 50. Tests were updated to assert non-negative integers matching live database inventory.

Turn to [02_REACT_JSX_AND_FORMS.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/02_REACT_JSX_AND_FORMS.md) for the exhaustive React 19, JSX, and 10-form audit.
