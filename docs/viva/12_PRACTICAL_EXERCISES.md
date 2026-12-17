# Pro Nutrition — Practical Viva Exercises
## 12. 20 Hands-On Student Practice Exercises with Expected Verification

---

### Exercise 1: Locate and Explain the React Entry Point
- **Objective:** Identify the physical code that mounts the React virtual tree into the browser DOM.
- **File to Open:** `src/main.jsx`
- **Steps:**
  1. Open `src/main.jsx`.
  2. Observe line 7: `createRoot(document.getElementById('root')).render(...)`.
  3. Locate `index.html` line 14: `<div id="root"></div>`.
- **Expected Result:** Understand that `createRoot` attaches React’s reconciliation engine to the root DOM container, wrapping `<App />` with `<StrictMode>` and `<AuthProvider>`.
- **Viva Concept Reinforced:** React 19 Concurrent Root mounting and root-level Context provision.

---

### Exercise 2: Identify the Component Responsible for a UI Button
- **Objective:** Trace a visible browser button back to its exact JSX definition and click handler.
- **Scenario:** The "QUICK VIEW" button on catalog product cards.
- **Files to Inspect:** `src/components/ProductCard.jsx`
- **Steps:**
  1. Open `src/components/ProductCard.jsx`.
  2. Find lines 105–112.
  3. Locate: `<button className="btn btn-secondary btn-sm" onClick={() => onQuickView(product)}>QUICK VIEW</button>`.
- **Expected Result:** Identify that clicking the button executes `onQuickView(product)` passed from `src/App.jsx`, which updates state `setActiveModalProduct(product)` to open `ProductModal.jsx`.
- **Viva Concept Reinforced:** Props callback invocation and parent state orchestration.

---

### Exercise 3: Inspect Controlled Input State Flow
- **Objective:** Observe how state binds bidirectionally to an input element.
- **File to Open:** `src/components/AccountModal.jsx`
- **Steps:**
  1. Inspect lines 420–435 for the "Full Name" input.
  2. Notice `value={profileForm.name}` and `onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}`.
- **Expected Result:** Demonstrate to the examiner that typing does not directly mutate the DOM; it invokes the state setter, which causes a re-render where the input receives the updated `value`.
- **Viva Concept Reinforced:** Controlled inputs vs uncontrolled inputs.

---

### Exercise 4: Locate the API Call Behind Express Checkout
- **Objective:** Find the exact network dispatch executed when a customer places an order.
- **Files to Open:** `src/components/CheckoutModal.jsx` and `src/services/orderService.js`
- **Steps:**
  1. Open `src/components/CheckoutModal.jsx` line 304.
  2. Find `const response = await orderService.createOrder({ shippingAddress, idempotencyKey });`.
  3. Open `src/services/orderService.js` lines 15–35.
  4. See the `fetch('/api/v1/orders', { method: 'POST', headers: { 'x-csrf-token', 'x-idempotency-key' } })` implementation.
- **Expected Result:** Trace the exact transition from component event handler to asynchronous HTTP fetch.
- **Viva Concept Reinforced:** Decoupled service layer pattern in frontend engineering.

---

### Exercise 5: Identify Which Controller Receives a Request
- **Objective:** Trace a backend URL path to its executing JavaScript function.
- **Scenario:** `POST /api/v1/orders`.
- **Files to Open:** `backend/server.js`, `backend/routes/orderRoutes.js`, `backend/controllers/orderController.js`
- **Steps:**
  1. In `server.js` line 72, see: `app.use("/api/v1/orders", orderRoutes);`.
  2. In `orderRoutes.js` line 23, see: `router.post("/", verifyCsrf, createCodOrder);`.
  3. In `orderController.js` line 109, locate `export const createCodOrder = async (req, res, next) => { ... }`.
- **Expected Result:** Confirm that the request is routed through `requireAuth` -> `verifyCsrf` -> `createCodOrder`.
- **Viva Concept Reinforced:** Express 5 Router hierarchy and middleware pipeline.

---

### Exercise 6: Find a Product by Slug in MongoDB Compass
- **Objective:** Execute a safe read-only query in MongoDB Compass.
- **Steps:**
  1. Open MongoDB Compass and connect to `mongodb://localhost:27017`.
  2. Click database `pronutrition` -> collection `products`.
  3. In the Filter bar, paste: `{ "slug": "whey-isolate-salted-caramel" }`.
  4. Click **Find**.
- **Expected Result:** Exactly one document appears with SKU `"WHEY-ISOLATE-CARAMEL"`, price `₹3,299`, and its embedded `variants` array.
- **Viva Concept Reinforced:** BSON querying and unique slug indexing.

---

### Exercise 7: Execute a GET Request in Postman with Assertions
- **Objective:** Validate an API endpoint independently using Postman test scripts.
- **Steps:**
  1. Create a `GET` request to `http://localhost:5000/api/v1/products`.
  2. In the **Tests** tab, add:
     ```javascript
     pm.test("Status is 200 and products exist", () => {
       pm.response.to.have.status(200);
       pm.expect(pm.response.json().products.length).to.be.at.least(8);
     });
     ```
  3. Click **Send**.
- **Expected Result:** Status 200 OK with green passing assertions in the Test Results tab.
- **Viva Concept Reinforced:** Automated API testing and regression verification.

---

### Exercise 8: Trigger and Explain a 401 Unauthorized Response
- **Objective:** Verify authentication enforcement on private endpoints.
- **Steps:**
  1. In Postman, clear all cookies for `localhost` via the Cookies manager.
  2. Send `GET http://localhost:5000/api/v1/orders/me`.
- **Expected Result:** Status `401 Unauthorized` with JSON:
  `{ "success": false, "code": "AUTHENTICATION_REQUIRED", "message": "Authentication required. Please log in." }`.
- **Viva Concept Reinforced:** Authentication gatekeeping via `requireAuth` middleware.

---

### Exercise 9: Demonstrate CSRF Rejection in Postman
- **Objective:** Prove that mutating endpoints reject requests lacking valid CSRF signatures.
- **Steps:**
  1. Log in via Postman (`POST /api/v1/auth/login`) to acquire authentication cookies.
  2. Send `POST http://localhost:5000/api/v1/user/addresses` with a dummy body, but **do not include** the `x-csrf-token` header.
- **Expected Result:** Status `403 Forbidden` with:
  `{ "success": false, "code": "CSRF_TOKEN_MISSING", "message": "CSRF token missing..." }`.
- **Viva Concept Reinforced:** Cross-Site Request Forgery mitigation via double-submit verification.

---

### Exercise 10: Find and Explain Mongoose Validation Constraints
- **Objective:** Locate schema-level validation rules in source code.
- **File to Open:** `backend/models/Review.js`
- **Steps:**
  1. Open `backend/models/Review.js` lines 24–46.
  2. Observe `rating`: `min: 1`, `max: 5`, with custom integer validator `validator: Number.isInteger`.
  3. Observe `comment`: `minlength: 5`, `maxlength: 2000`.
- **Expected Result:** Explain that Mongoose rejects invalid data *before* writing to MongoDB, returning a `ValidationError` formatted by `errorHandler.js` into a `400 Bad Request`.
- **Viva Concept Reinforced:** Schema-level data validation vs database engine constraints.

---

### Exercise 11: Identify the Atomic Stock Reservation Query
- **Objective:** Locate the exact lines that prevent inventory overselling.
- **File to Open:** `backend/controllers/orderController.js`
- **Steps:**
  1. Open lines 397–416.
  2. Identify `$elemMatch` on `variants` and the positional operator `variants.$.stock`.
- **Expected Result:** Explain why matching both SKU and stock inside the same array element prevents cross-variant inventory corruption.
- **Viva Concept Reinforced:** Atomic concurrency control in NoSQL document databases.

---

### Exercise 12: Explain Access Token Expiry and Verification
- **Objective:** Trace how token lifetime is established and verified.
- **Files to Open:** `backend/config/jwtConfig.js` and `backend/services/tokenService.js`
- **Steps:**
  1. In `jwtConfig.js` line 21, see `ACCESS_TOKEN_MAX_AGE_MS = 15 * 60 * 1000`.
  2. In `tokenService.js` line 39, see `.setExpirationTime("15m")`.
  3. In `tokenService.js` line 53, see `jose.jwtVerify(...)`.
- **Expected Result:** Explain that token expiration is cryptographically baked into the `exp` claim, allowing servers to reject expired tokens without database lookups.
- **Viva Concept Reinforced:** Stateless time-bound authentication tokens.

---

### Exercise 13: Trace Login from React to MongoDB
- **Objective:** Follow an end-to-end request across the entire stack.
- **Steps:**
  1. Form: `AuthModal.jsx` line 94 (`handleLoginSubmit`).
  2. Service: `authService.js` line 70 (`login`).
  3. Route: `authRoutes.js` line 37 (`POST /login`).
  4. Controller: `authController.js` line 107 (`login`).
  5. Hashing: `argon2.verify(user.passwordHash, password)`.
  6. Model: `RefreshToken.create(...)` in `RefreshToken.js`.
  7. Cookies: `res.cookie(ACCESS_COOKIE_NAME, ...)` with `httpOnly: true`.
- **Expected Result:** Complete mental map of full-stack request execution.
- **Viva Concept Reinforced:** Multi-tier architectural tracing.

---

### Exercise 14: Trace Verified Purchase Review Creation
- **Objective:** Explain the lifecycle of customer social proof.
- **Files to Open:** `backend/controllers/reviewController.js`
- **Steps:**
  1. Inspect lines 140–210 in `reviewController.js`.
  2. Observe how `Order.findOne({ user, items.product, status: { $in: [...] } })` checks eligibility.
  3. Observe the aggregate rating calculation using `Review.aggregate([ { $match }, { $group } ])`.
- **Expected Result:** Understand that reviews compute verified purchase status dynamically and update aggregate product ratings.
- **Viva Concept Reinforced:** MongoDB Aggregation Pipeline (`$match`, `$group`, `$avg`).

---

### Exercise 15: Debug a Failed API Call in Chrome DevTools
- **Objective:** Use browser developer tools to inspect and diagnose network errors.
- **Steps:**
  1. Open Chrome DevTools (`F12`) -> **Network** tab.
  2. Filter by `Fetch/XHR`.
  3. Attempt an action (like viewing an order).
  4. Inspect the request:
     - **Headers:** Check `Request Headers` for cookies (`pronutrition.access`) and `x-csrf-token`.
     - **Response:** Check the status code and JSON payload (`{ success: false, message: ... }`).
- **Expected Result:** Know how to debug network issues in real-time during an oral viva.
- **Viva Concept Reinforced:** Client-side network debugging and HTTP inspection.

---

### Exercise 16: Contrast GET vs POST Semantics in Source Code
- **Objective:** Show how Pro Nutrition adheres to REST method conventions.
- **Files to Open:** `backend/routes/cartRoutes.js`
- **Steps:**
  1. Compare line 19 (`router.get("/", getCart)`) with line 22 (`router.post("/items", verifyCsrf, addToCart)`).
  2. Observe that `GET` does not require CSRF verification because safe methods do not alter server state.
  3. Observe that `POST` requires `verifyCsrf` because it modifies database records.
- **Expected Result:** Explain HTTP method safety and why CSRF protection applies exclusively to state-changing operations.
- **Viva Concept Reinforced:** Safe vs non-safe HTTP methods in web security.

---

### Exercise 17: Locate CSS Grid Layout Declarations
- **Objective:** Identify modern two-dimensional CSS layouts in the stylesheet.
- **File to Open:** `src/App.css`
- **Steps:**
  1. Search for `.product-grid`.
  2. Observe:
     ```css
     display: grid;
     grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
     gap: 2rem;
     ```
- **Expected Result:** Explain how `repeat(auto-fill, minmax(...))` creates a fully responsive, auto-wrapping product card layout without requiring media queries for every screen breakpoint.
- **Viva Concept Reinforced:** Modern CSS Grid responsive design techniques.

---

### Exercise 18: Inspect CSS Theme Custom Properties
- **Objective:** Trace CSS variable scoping between light and dark modes.
- **File to Open:** `src/App.css`
- **Steps:**
  1. Inspect `:root` (lines 1–50) for light theme tokens: `--bg-surface: #FAFAF8;`, `--text-primary: #121212;`.
  2. Inspect `[data-theme="dark"]` (lines 51–100) for dark theme tokens: `--bg-surface: #121212;`, `--text-primary: #F5F5F3;`.
- **Expected Result:** Explain that changing the DOM attribute `data-theme` switches the active CSS variable values throughout the entire page in 0 milliseconds.
- **Viva Concept Reinforced:** CSS Custom Properties and theme switching.

---

### Exercise 19: Explain Package Scripts in `package.json`
- **Objective:** Explain the build, development, and testing commands.
- **File to Open:** `package.json` and `backend/package.json`
- **Steps:**
  1. In root `package.json`:
     - `npm run dev`: Runs `vite` development server with Hot Module Replacement (HMR).
     - `npm run build`: Executes `vite build` to bundle, tree-shake, and minify assets into `dist/`.
     - `npm run lint`: Runs `oxlint` for fast Rust-based static syntax checking.
  2. In `backend/package.json`:
     - `npm run dev`: Executes `node --watch server.js` to auto-restart the Express server upon file changes.
- **Expected Result:** Demonstrate command-line fluency and understand build toolchains.
- **Viva Concept Reinforced:** Node.js package automation scripts.

---

### Exercise 20: Explain Why Automated Tests Do Not Guarantee Visual Correctness
- **Objective:** Explain the boundary between backend integration tests and frontend visual quality.
- **Scenario:** The backend tests in `backend/scripts/` report hundreds of passing assertions, but an input label might still overlap visually or a modal might render offscreen.
- **Steps:**
  1. Open `backend/scripts/testFrontendCheckoutIntegration.js`.
  2. Observe that tests assert HTTP response codes, JSON fields, and database states.
  3. Explain that automated API tests do not render pixels, execute CSS cascading, or compute layout geometries.
- **Expected Result:** Articulate the distinct roles of API testing (business logic correctness) vs Visual QA (browser viewport inspection, CSS auditing, and UX verification).
- **Viva Concept Reinforced:** Software testing pyramid (Unit, Integration, API, E2E, Visual).

Turn to [13_QUICK_REVISION.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/13_QUICK_REVISION.md) for last-minute pitches, 50 definitions, and the 1-page cheat sheet.
