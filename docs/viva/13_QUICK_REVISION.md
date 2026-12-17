# Pro Nutrition — Quick Viva Revision Guide
## 13. Project Pitches, 50 Core Definitions, Important Commands & Last-Minute Cheat Sheet

---

### 1. The Presentation Scripts

#### 1.1 The One-Minute Project Pitch
> *"Good morning, Examiner. My project is **Pro Nutrition**, a full-stack e-commerce web application for premium athletic supplements.
>
> It is built on a modern JavaScript stack featuring **React 19** and **Vite 8** on the frontend, communicating asynchronously via a RESTful API with a **Node.js Express 5** backend, backed by **MongoDB** via **Mongoose 9**.
>
> Key features include a dynamic 8-product catalog with multi-flavor variants, a responsive shopping cart with guest-to-account merging, Cash on Delivery checkout with idempotency protection against duplicate orders, saved address management, order cancellation with inventory restoration, and verified buyer product reviews.
>
> The application implements enterprise-grade security: passwords hashed with **Argon2id**, authentication via **15-minute HttpOnly signed JWT access tokens** paired with **7-day rotating refresh tokens**, and state-changing mutations protected by **HMAC-SHA256 double-submit CSRF cookies**."*

---

#### 1.2 The Three-Minute Architecture Explanation
> *"To explain the architectural flow of Pro Nutrition, let us trace how a request travels through our four tiers:
>
> **1. The Client Tier:** Our frontend is a Single Page Application rendered on the client using React 19 and bundled via Vite. State is managed through functional components and three central React Contexts: `AuthContext` for credentials, `CartContext` for cart state, and `WishlistContext` for saved items. The UI styling uses pure CSS3 Custom Properties supporting instant zero-millisecond switching between an Ivory Light theme and a Charcoal Dark theme.
>
> **2. The Communication Layer:** All communication occurs over asynchronous HTTP/REST. Because we enable credentials in CORS, our backend issues secure, `HttpOnly`, `SameSite=Lax` cookies that are immune to XSS token theft. State-changing requests include a matching `x-csrf-token` header to prevent Cross-Site Request Forgery.
>
> **3. The Application Tier:** Our Express 5 backend mounts an ordered middleware pipeline: Helmet for HTTP security headers, CORS origin filtering, JSON body parsers, Cookie parsers, and custom CSRF initialization. Controller business logic is strictly decoupled into asynchronous functions that forward exceptions to a centralized error handler.
>
> **4. The Data Persistence Tier:** Our MongoDB database (`pronutrition`) is modeled using Mongoose 9 across 11 collections. We use embedded subdocuments for immutable historical snapshots (such as order items and shipping addresses) and document references for live entities. To prevent overselling under high concurrency, our order placement uses atomic single-document updates with `$elemMatch` to check and decrement variant inventory in a single atomic database operation."*

---

#### 1.3 The Five-Minute Technical Deep-Dive
*(See Section 1 of [01_PROJECT_ARCHITECTURE.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/01_PROJECT_ARCHITECTURE.md) and Section 1 of [05_JWT_AUTH_AND_SECURITY.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/05_JWT_AUTH_AND_SECURITY.md) for the extended script detailing the JWT migration and `$elemMatch` concurrency).*

---

### 2. 50 Essential Definitions for Web Technologies Viva

| # | Technical Term | One-Sentence Viva Definition |
| :---: | :--- | :--- |
| **1** | **DOM** | The Document Object Model; an in-memory, object-oriented tree representation of HTML created by the browser. |
| **2** | **Virtual DOM** | A lightweight in-memory JavaScript representation of the real DOM used by React for fast diffing and minimal physical updates. |
| **3** | **Reconciliation** | React's diffing algorithm that compares previous and current Virtual DOM trees to determine minimal necessary DOM mutations. |
| **4** | **JSX** | JavaScript XML; a syntax extension allowing declarative HTML-like component markup directly inside JavaScript files. |
| **5** | **Prop** | Read-only input data passed downwards from a parent React component to a child component. |
| **6** | **State** | Mutable internal data managed within a React component that triggers a re-render when modified via its setter function. |
| **7** | **Hook** | A special React function (starting with `use`) allowing functional components to hook into React state and lifecycle features. |
| **8** | **Controlled Component** | A form input whose displayed value is governed strictly by React state, reporting updates via `onChange`. |
| **9** | **Prop Drilling** | The anti-pattern of passing props through intermediate components that do not need them merely to reach deeply nested children. |
| **10** | **React Context** | A built-in React API providing global state to an entire component sub-tree without passing props through intermediate layers. |
| **11** | **Closure** | The combination of a function bundled with references to its surrounding lexical environment, even after outer execution ends. |
| **12** | **Event Loop** | The runtime mechanism in JavaScript that coordinates execution between the call stack, microtask queue, and macrotask queue. |
| **13** | **Single Page Application (SPA)** | A web application that loads a single HTML shell, dynamically updating the view via JavaScript without full page reloads. |
| **14** | **Client-Side Rendering (CSR)** | An architecture where the browser downloads a minimal HTML shell and builds the UI using client-side JavaScript execution. |
| **15** | **Server-Side Rendering (SSR)** | An architecture where the web server renders the component tree to complete HTML on each request before sending it to the client. |
| **16** | **Hydration** | The process where client-side React attaches event listeners to pre-rendered HTML sent by an SSR server. |
| **17** | **CSS Box Model** | The layout model comprising Content, Padding, Border, and Margin that governs element dimensions. |
| **18** | **CSS Specificity** | The weighting system browsers use to determine which CSS rule applies when multiple selectors match an element. |
| **19** | **CSS Flexbox** | A one-dimensional CSS layout model designed for distributing space and aligning items along a single axis (row or column). |
| **20** | **CSS Grid** | A two-dimensional CSS layout model designed for constructing complex grid layouts along both rows and columns simultaneously. |
| **21** | **CSS Custom Properties** | User-defined CSS variables declared with `--name` and referenced with `var(--name)` that can cascade and be toggled dynamically. |
| **22** | **Media Query** | A CSS rule (`@media`) that applies conditional styling blocks based on device characteristics like viewport width. |
| **23** | **Stacking Context** | An isolated three-dimensional rendering layer in the browser wherein child `z-index` values are localized. |
| **24** | **REST** | Representational State Transfer; an architectural style for stateless, client-server web services using standard HTTP methods. |
| **25** | **Idempotent Method** | An HTTP method (like GET, PUT, DELETE) where executing identical requests multiple times produces the same server state as a single request. |
| **26** | **Safe Method** | An HTTP method (like GET or HEAD) that does not alter server state or perform mutations. |
| **27** | **CORS** | Cross-Origin Resource Sharing; an HTTP header mechanism allowing servers to whitelist cross-origin requests and credentials. |
| **28** | **Same-Origin Policy** | A core browser security rule prohibiting scripts on one origin from reading or modifying data from another origin without permission. |
| **29** | **Cookie** | A small string of key-value data stored by the browser and automatically attached in the `Cookie` header on matching HTTP requests. |
| **30** | **HttpOnly Cookie** | A cookie flag instructing the browser to hide the cookie from client JavaScript (`document.cookie`), neutralizing XSS token theft. |
| **31** | **SameSite Cookie** | A cookie attribute (`Strict`, `Lax`, `None`) controlling whether cookies are sent along with cross-site requests to defend against CSRF. |
| **32** | **XSS** | Cross-Site Scripting; a security vulnerability where an attacker injects malicious client-side JavaScript into a trusted website. |
| **33** | **CSRF** | Cross-Site Request Forgery; an attack tricking an authenticated user's browser into executing unwanted state-changing actions. |
| **34** | **JWT** | JSON Web Token; a compact, URL-safe standard (RFC 7519) representing claims securely via Header, Payload, and Signature. |
| **35** | **HMAC** | Hash-based Message Authentication Code; a cryptographic construction calculating a message digest using a secret key (e.g. HS256). |
| **36** | **Argon2id** | A state-of-the-art memory-hard password hashing algorithm resistant to GPU cracking and side-channel timing attacks. |
| **37** | **Node.js** | A cross-platform JavaScript runtime built on Chrome's V8 engine that executes JavaScript code server-side asynchronously. |
| **38** | **Express.js** | A fast, minimalist web framework for Node.js providing robust routing, HTTP utilities, and middleware architecture. |
| **39** | **Middleware** | A function in Express with access to `req`, `res`, and `next` that executes sequentially in the request-response lifecycle. |
| **40** | **MongoDB** | A document-oriented NoSQL database that stores data in flexible, JSON-like BSON documents. |
| **41** | **BSON** | Binary JSON; the binary serialization format MongoDB uses to store documents with data types like Date and ObjectId. |
| **42** | **Mongoose** | An Object Data Modeling (ODM) library for MongoDB providing schema validation, type casting, and query construction. |
| **43** | **ObjectId** | A unique 12-byte identifier automatically generated by MongoDB as the primary key (`_id`) for every document. |
| **44** | **B-Tree Index** | A balanced tree data structure MongoDB maintains to allow logarithmic search times without scanning whole collections. |
| **45** | **TTL Index** | A Time-To-Live index that instructs MongoDB to automatically delete documents once an expiration timestamp is reached. |
| **46** | **Partial Index** | An index that indexes only documents that satisfy a specified filter expression, saving memory and enforcing conditional uniqueness. |
| **47** | **`$elemMatch`** | A MongoDB query operator ensuring multiple query conditions match the exact same array element rather than disparate elements. |
| **48** | **Postman** | An industry-standard collaboration platform for designing, building, manually testing, and automating RESTful APIs. |
| **49** | **Rate Limiting** | An infrastructure or application control that restricts incoming requests from an IP address to prevent brute-force attacks. |
| **50** | **Idempotency Key** | A unique client-generated UUID sent in an HTTP header ensuring retried requests do not execute duplicate state-changing mutations. |

---

### 3. Essential Commands to Memorize

#### 3.1 Project Execution Commands (Windows PowerShell)

```powershell
# 1. Start MongoDB (Service Check)
Get-Service -Name MongoDB

# 2. Start Express 5 Backend (Port 5000)
cd d:\Projects\WT\Class_React\a-pro-nutrition\backend
npm run dev
# (Runs: node --watch server.js)

# 3. Start Vite 8 Frontend (Port 5173)
cd d:\Projects\WT\Class_React\a-pro-nutrition
npm run dev
# (Runs: vite)

# 4. Build React Application for Production
npm run build
# (Runs: vite build -> outputs to dist/)

# 5. Run Fast Static Linter
npm run lint
# (Runs: oxlint)
```

#### 3.2 Automated Test Execution Commands (Run from `backend/`):

```powershell
cd d:\Projects\WT\Class_React\a-pro-nutrition\backend

# Safe Read-Only Catalog Test
node scripts/testProductApi.js

# Test Auth Flow
node scripts/testAuthFlow.js

# Exhaustive JWT Security Test Suite
node scripts/testJwtAuth.js

# Test Cart & Frontend Integration
node scripts/testCartApi.js
node scripts/testFrontendCartIntegration.js

# Test Order Lifecycle & Idempotency
node scripts/testOrderApi.js
node scripts/testFrontendCheckoutIntegration.js

# Test User Dashboard & Address CRUD
node scripts/testAccountAndOrders.js

# Test Verified Reviews
node scripts/testReviewApi.js
```

---

### 4. Top 25 Files to Memorize for the Viva

| Priority | Exact Relative Path | Why It Matters / What to Explain |
| :---: | :--- | :--- |
| **1** | `backend/server.js` | Express app initialization, ordered middleware pipeline (Helmet, CORS, CSRF), route mounting. |
| **2** | `backend/controllers/orderController.js` | `$elemMatch` atomic stock deduction (lines 397–416), idempotency, COD checkout, cancel restoration. |
| **3** | `backend/controllers/authController.js` | Registration, login, Argon2id, refresh token rotation, logout, OTP flow. |
| **4** | `backend/middleware/auth.js` | `requireAuth` middleware, JWT verification, JTI blacklist check, `tokenVersion` check. |
| **5** | `backend/middleware/csrf.js` | Double-submit CSRF cookie generation, HMAC signing, and timing-safe verification. |
| **6** | `backend/services/tokenService.js` | JWT access token creation via `jose`, opaque refresh token generation, SHA-256 hashing. |
| **7** | `backend/config/jwtConfig.js` | Token lifetimes, startup key entropy validation, HttpOnly cookie options. |
| **8** | `backend/models/User.js` | User schema, Argon2id hash, `tokenVersion`, `toSafeObject()` instance method. |
| **9** | `backend/models/Product.js` | Catalog schema, multi-flavor variants, stock, visual packaging configs, virtual `id`. |
| **10** | `backend/models/Order.js` | Order schema, embedded items/address snapshots, `idempotencyKey`, status enum. |
| **11** | `backend/models/OrderIdempotency.js` | In-progress checkout locks, partial unique index, payload hash fingerprint. |
| **12** | `backend/models/RefreshToken.js` | Hashed refresh tokens, token family identifier, rotation reasons, TTL index. |
| **13** | `src/App.jsx` | Root React component, theme manager (`data-theme`), catalog loading, modal orchestration. |
| **14** | `src/context/AuthContext.jsx` | Global authentication state, session bootstrapping via `getMe()`, silent refresh sync. |
| **15** | `src/context/CartContext.jsx` | Shopping cart state, `localStorage` guest persistence, authenticated server sync. |
| **16** | `src/components/CheckoutModal.jsx` | Express checkout form, controlled address inputs, client validation, stable idempotency ref. |
| **17** | `src/components/AuthModal.jsx` | 5-in-1 authentication modal (Login, Register, Forgot, OTP, Reset) with view switching. |
| **18** | `src/components/AccountModal.jsx` | Personal details form, saved address CRUD, order history viewing and cancellation. |
| **19** | `src/components/ProductCard.jsx` | Presentation card, props, quick view event, wishlist heart toggle, bestseller badge. |
| **20** | `src/components/ProductModal.jsx` | Detailed product modal, variant selector, nutrition facts, review submission form. |
| **21** | `src/components/ProductImage.jsx` | WebP photographic image renderer with fallback to algorithmic SVG packaging. |
| **22** | `src/services/authService.js` | Client-side fetch wrapper for authentication with 401 silent refresh interceptor. |
| **23** | `src/services/orderService.js` | Order creation and cancellation API client with idempotency headers. |
| **24** | `src/App.css` | 5400-line global stylesheet, CSS Custom Properties, dual-theme palette tokens. |
| **25** | `package.json` | React 19 and Vite 8 dependencies and build toolchain configurations. |

---

### 5. Last-Minute Viva Cheat Sheet (Read 10 Minutes Before Exam!)

- **Brand:** **Pro Nutrition** (Sports nutrition e-commerce).
- **Stack:** React 19 + Vite 8 (Port 5173), Express 5 + Mongoose 9 + Node.js (Port 5000), MongoDB (Port 27017, Database `pronutrition`).
- **Catalog:** 8 Products, 6 Categories (`protein`, `creatine`, `performance`, `mass-gainer`, `plant-protein`, `vitamins`).
- **Inventory Concurrency:** Uses `$elemMatch` in `orderController.js` lines 397–416 on `variants` array. Prevents variant mismatch and overselling!
- **Order Idempotency:** Client sends UUID in `x-idempotency-key` header. `OrderIdempotency` acquires lease with status `in_progress`. Replays return cached order without re-decrementing stock.
- **Passwords:** Hashed with **Argon2id** (`argon2.argon2id`).
- **Tokens:** Access token is a **15-minute signed JWT** via `jose` in HttpOnly cookie `pronutrition.access`. Refresh token is an **80-char hex string** in HttpOnly cookie `pronutrition.refresh` scoped to `/api/v1/auth`, stored as a **SHA-256 hash** in MongoDB with a 7-day TTL index.
- **CSRF:** HMAC-SHA256 double-submit cookie. Cookie `XSRF-TOKEN` is readable; client sends identical value in `x-csrf-token` header. Verified using `crypto.timingSafeEqual()`.
- **Single-Device Logout:** Puts access token JTI in `RevokedToken` collection (TTL index).
- **Multi-Device Logout:** Revokes all refresh tokens and increments `user.tokenVersion`.
- **Theme:** CSS custom properties toggled by `document.documentElement.setAttribute('data-theme', theme)`, persisted to `localStorage('apro_theme')`.

Turn to [14_STUDY_PLAN.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/14_STUDY_PLAN.md) to follow the structured 7-day and emergency 2-day study schedules.
