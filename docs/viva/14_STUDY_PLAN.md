# Pro Nutrition — Structured Viva Study Plans
## 14. 7-Day Mastery Schedule & 2-Day Emergency Preparation Roadmap

---

### Part A: The 7-Day Mastery Study Schedule

This 7-day schedule is engineered for deep comprehension and technical confidence. It pairs syllabus-level theory directly with real files in your Pro Nutrition codebase.

---

#### Day 1: System Architecture, Folder Structure & Web Foundations
- **Primary Objective:** Master the full-stack architecture, folder organization, and core HTML/CSS/JS mechanics.
- **Documents to Read:**
  - `00_START_HERE.md`
  - `01_PROJECT_ARCHITECTURE.md`
- **Source Files to Inspect:**
  - Root: `package.json`, `vite.config.js`, `index.html`
  - Styling: `src/index.css`, `src/App.css` (lines 1–150 for theme variables)
- **Hands-On Exercises:** Exercises 1, 17, 18 from `12_PRACTICAL_EXERCISES.md`.
- **Key Learning Outcomes:**
  1. Ability to explain client-server separation (Port 5173 vs Port 5000).
  2. Fluent explanation of CSS Custom Properties, `:root`, `[data-theme="dark"]`, and CSS Grid `.product-grid`.
  3. Understanding of HTML5 semantic structure and font preconnection.
- **Self-Assessment Check:**
  - *Can you explain what happens when the user types `http://localhost:5173`?* (See Q1).
  - *Can you explain why CSS Grid was chosen over Flexbox for the catalog?* (See Q21).

---

#### Day 2: React 19, JSX, Components, Props, State & Hooks
- **Primary Objective:** Understand the component lifecycle, virtual DOM diffing, and how hooks manage reactive data.
- **Document to Read:**
  - `02_REACT_JSX_AND_FORMS.md` (Sections 1 & 2)
- **Source Files to Inspect:**
  - Components: `src/components/ProductCard.jsx`, `src/components/ProductModal.jsx`, `src/components/ProductImage.jsx`
  - Root Component: `src/App.jsx`
- **Hands-On Exercises:** Exercises 2, 14, 25 from `12_PRACTICAL_EXERCISES.md`.
- **Key Learning Outcomes:**
  1. Explaining the difference between props (immutable input) and state (mutable reactive data).
  2. Mastery of `useState`, `useEffect` (with cleanups), `useCallback`, `useMemo`, and `useRef`.
  3. Explaining why unique `key` props (`product.slug`) are mandatory for reconciled lists.
- **Self-Assessment Check:**
  - *If an examiner asks: "Why not use array index for keys?", what is your answer?* (See Q59).
  - *What does the cleanup function in `useEffect` do in `CheckoutModal.jsx`?* (See Snippet 26).

---

#### Day 3: Forms, React Contexts & Frontend API Services
- **Primary Objective:** Master all 10 controlled form workflows, global context providers, and client fetch services.
- **Document to Read:**
  - `02_REACT_JSX_AND_FORMS.md` (Sections 3 & 4)
- **Source Files to Inspect:**
  - Contexts: `src/context/AuthContext.jsx`, `src/context/CartContext.jsx`, `src/context/WishlistContext.jsx`
  - Forms: `src/components/AuthModal.jsx`, `src/components/CheckoutModal.jsx`, `src/components/AccountModal.jsx`
  - Services: `src/services/authService.js`, `src/services/orderService.js`
- **Hands-On Exercises:** Exercises 3, 4, 23 from `12_PRACTICAL_EXERCISES.md`.
- **Key Learning Outcomes:**
  1. Explaining controlled inputs with `value`, `onChange`, and `e.preventDefault()`.
  2. Tracing how `CartContext` merges `localStorage` items upon customer login.
  3. Describing the silent token refresh interceptor in `authService.js`.
- **Self-Assessment Check:**
  - *Why are controlled inputs superior to uncontrolled inputs in e-commerce checkout?* (See Section 4 of `02_REACT_JSX_AND_FORMS.md`).
  - *What happens when `handleSubmitOrder` is triggered with an invalid phone number?* (See Trace 18).

---

#### Day 4: Node.js, Express 5, Routes, Controllers & Middleware Pipeline
- **Primary Objective:** Understand the server request lifecycle, middleware sequencing, and async error handling.
- **Document to Read:**
  - `03_NODE_EXPRESS_BACKEND.md`
- **Source Files to Inspect:**
  - Server: `backend/server.js`
  - Middleware: `backend/middleware/auth.js`, `backend/middleware/csrf.js`, `backend/middleware/errorHandler.js`, `backend/middleware/rateLimiter.js`
  - Routes: `backend/routes/authRoutes.js`, `backend/routes/orderRoutes.js`
- **Hands-On Exercises:** Exercises 5, 11, 21, 24 from `12_PRACTICAL_EXERCISES.md`.
- **Key Learning Outcomes:**
  1. Tracing the 9-stage middleware order in `server.js` (Helmet -> CORS -> JSON parser -> Cookies -> CSRF -> Routes -> 404 -> ErrorHandler).
  2. Understanding Express 5 error propagation via `next(err)`.
  3. Explaining CORS headers with credentials.
- **Self-Assessment Check:**
  - *Why must error-handling middleware declare 4 parameters?* (See Q69).
  - *Why must the 404 handler be placed after route definitions?* (See Snippet 30).

---

#### Day 5: MongoDB, Mongoose 9, Schemas, `$elemMatch` & Compass
- **Primary Objective:** Master data modeling, atomic concurrency, subdocument arrays, and MongoDB Compass live inspection.
- **Document to Read:**
  - `04_MONGODB_MONGOOSE.md`
- **Source Files to Inspect:**
  - Models: `backend/models/User.js`, `backend/models/Product.js`, `backend/models/Order.js`, `backend/models/OrderIdempotency.js`, `backend/models/RefreshToken.js`
  - Controller: `backend/controllers/orderController.js` (lines 390–450)
- **Hands-On Exercises:** Exercises 6, 10, 11, 14 from `12_PRACTICAL_EXERCISES.md`.
- **Key Learning Outcomes:**
  1. Explaining the difference between live document references (`Cart`) and embedded snapshots (`Order`).
  2. Line-by-line mastery of the `$elemMatch` query preventing overselling.
  3. Live demonstration of safe queries in MongoDB Compass.
- **Self-Assessment Check:**
  - *Why would an update query using separate `variants.sku` and `variants.stock` fail?* (See Section 4 of `04_MONGODB_MONGOOSE.md`).
  - *What does a TTL index do in `RefreshToken.js`?* (See Snippet 8).

---

#### Day 6: JWT Authentication, Cookies, CSRF & Postman Testing
- **Primary Objective:** Deep-dive into web security, token rotation, cookies, and manual API verification via Postman.
- **Documents to Read:**
  - `05_JWT_AUTH_AND_SECURITY.md`
  - `06_COMPLETE_API_REFERENCE.md`
  - `07_POSTMAN_API_PRACTICAL.md`
- **Source Files to Inspect:**
  - `backend/services/tokenService.js`, `backend/config/jwtConfig.js`
  - Postman: Import `ProNutrition_Postman_Collection.json`
- **Hands-On Exercises:** Exercises 7, 8, 9, 12 from `12_PRACTICAL_EXERCISES.md`.
- **Key Learning Outcomes:**
  1. Explaining JWT claims (`sub`, `tv`, `jti`, `exp`, `iss`, `aud`) and Argon2id hashing.
  2. Demonstrating why `HttpOnly` cookies protect against XSS and why CSRF double-submit protection is needed.
  3. Executing live API requests and assertions in Postman.
- **Self-Assessment Check:**
  - *How does the server invalidate an access token upon logout?* (See Snippets 3 & 17).
  - *What happens when a refresh token is replayed outside the 15-second grace window?* (See Flow 4 in `05_JWT_AUTH_AND_SECURITY.md`).

---

#### Day 7: Complete End-to-End Rehearsal & Mock Viva
- **Primary Objective:** Perform full live demonstrations, rehearse the 15-minute presentation script, and test question responses.
- **Documents to Read:**
  - `08_FEATURE_FLOW_DIAGRAMS.md`
  - `10_CODE_WALKTHROUGH.md`
  - `11_LIVE_DEMO_GUIDE.md`
  - `13_QUICK_REVISION.md`
- **Practice Routine:**
  1. Open VS Code, Postman, MongoDB Compass, and Chrome at `http://localhost:5173`.
  2. Deliver the 1-minute pitch and 3-minute architecture pitch out loud using a timer.
  3. Rehearse Demo A through Demo H following `11_LIVE_DEMO_GUIDE.md`.
  4. Pick 10 random questions from `09_VIVA_QUESTION_BANK.md` and answer them verbally.
- **Final Confidence Check:** You are now 100% prepared for an Outstanding grade.

---

### Part B: The 2-Day Emergency Preparation Plan

If your viva is in 48 hours, follow this high-intensity crash schedule focusing on maximum examiner impact:

#### Day 1 (The Architecture & Security Sprint):
- **Morning (3 Hours):**
  - Read `13_QUICK_REVISION.md` thoroughly (memorize 1-minute pitch, 3-minute pitch, and the last-minute cheat sheet).
  - Read `00_START_HERE.md` and `01_PROJECT_ARCHITECTURE.md`.
- **Afternoon (3 Hours):**
  - Read `05_JWT_AUTH_AND_SECURITY.md` (Focus on Argon2id, 15m access token, rotating refresh token, HttpOnly cookies, and CSRF).
  - Open Postman: practice `GET /products`, `POST /login`, and inspect cookies in the Cookie Jar following `07_POSTMAN_API_PRACTICAL.md`.
- **Evening (2 Hours):**
  - Open MongoDB Compass: inspect `products` (variants) and `orders` (embedded snapshots).
  - Read Section 4 of `04_MONGODB_MONGOOSE.md` (the `$elemMatch` inventory case study).

#### Day 2 (The Code Walkthrough & Live Demo Drill):
- **Morning (3 Hours):**
  - Read `10_CODE_WALKTHROUGH.md` (Review all 30 snippets, focusing especially on Snippets 1, 2, 3, 4, 5, 8, 12, 13, 15, and 18).
  - Read `02_REACT_JSX_AND_FORMS.md` (Review Controlled inputs and the 10 forms).
- **Afternoon (3 Hours):**
  - Read `09_VIVA_QUESTION_BANK.md` (Focus on Section 8 Security and Section 9 Project-specific questions).
  - Practice the live demonstration script in `11_LIVE_DEMO_GUIDE.md` twice from start to finish.
- **Evening (2 Hours):**
  - Re-read the Last-Minute Cheat Sheet in `13_QUICK_REVISION.md`.
  - Verify that MongoDB, Express (`npm run dev`), and Vite (`npm run dev`) launch cleanly without errors.
  - Rest well before your examination.

Turn to [ProNutrition_Postman_Collection.json](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/ProNutrition_Postman_Collection.json) to import the ready-to-run Postman collection.
