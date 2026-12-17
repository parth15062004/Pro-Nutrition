# Pro Nutrition — Web Technologies Viva Preparation Handbook
## 00. START HERE: Examiner Mindset, Roadmap & Handbook Guide

---

### Welcome to Your Viva Preparation

This handbook is your comprehensive, exhaustive study system for the Web Technologies practical and oral examination based on the **Pro Nutrition** full-stack e-commerce project.

As your senior technical instructor and examination auditor, this entire guide has been constructed via a **100% read-only source-code audit** of your real workspace at:
`d:\Projects\WT\Class_React\a-pro-nutrition`

Every component, function, hook, route, controller, Mongoose schema, query operator, security mechanism, and test script described in these pages corresponds to the **actual current codebase**. Nothing has been guessed, simulated, or invented.

---

### The Examiner's Perspective: What Are They Looking For?

In an undergraduate or graduate Web Technologies practical viva, examiners do not just want to see a website running on `localhost`. Anyone can follow a YouTube tutorial or run a boilerplate template. The examiner wants to verify **authenticity, deep technical comprehension, and architecture-level thinking**.

Examiners will probe four distinct competency layers:

1. **Foundational Web Mechanics:**
   - How does the browser communicate with the server? (HTTP protocol, methods, status codes, headers, cookies, CORS).
   - What is the difference between client-side rendering (React) and server-side processing (Express)?
   - How does the DOM work, how does CSS cascading and specificity work, and how does JavaScript execute (Event Loop, asynchronous microtasks/macrotasks)?

2. **React 19 Component & State Lifecycle:**
   - Why use React instead of vanilla DOM manipulation?
   - How do props, state, hooks (`useState`, `useEffect`, `useContext`, `useCallback`, `useMemo`, `useRef`), and Context Providers manage application data?
   - How do controlled forms work (`onChange`, `onSubmit`, `e.preventDefault()`, input validation)?

3. **Backend API Engineering & Middleware:**
   - How does Express 5 process a request through its middleware pipeline (Helmet, CORS, JSON parser, Cookie Parser, CSRF initialization, Route handlers, Centralized Error Handling)?
   - How are asynchronous errors handled?
   - What makes a RESTful API well-architected?

4. **Data Persistence, Concurrency & Security:**
   - Why NoSQL / MongoDB? How does Mongoose model documents, subdocuments, and relationships?
   - How does the application prevent race conditions and inventory overselling using atomic MongoDB queries (`$elemMatch`, `$inc`, `$set`)?
   - How does authentication work? Why was the project migrated from server-side sessions to signed JWT access tokens with rotating refresh tokens, Argon2id hashing, and double-submit CSRF cookies?

---

### Project Identity Card

| Property | Actual Value in Source Code |
| :--- | :--- |
| **Project Name** | **Pro Nutrition** (Premium Sports Nutrition E-Commerce) |
| **Frontend Framework** | React 19 (`^19.2.8`) with Vite 8 (`^8.2.2`) |
| **Language & Modules** | JavaScript (ESM — ECMAScript Modules throughout frontend & backend) |
| **Styling** | Pure CSS3 (`src/index.css`, `src/App.css`), CSS Custom Properties (Variables), Dual Theme (Light & Dark) |
| **Backend Framework** | Node.js with Express 5 (`^5.2.1`) |
| **Database & ODM** | MongoDB (Local replica/standalone) with Mongoose 9 (`^9.10.3`) |
| **Database Name** | `pronutrition` (`mongodb://localhost:27017/pronutrition`) |
| **Password Hashing** | Argon2id (`argon2 ^0.45.1`) with memory-hard cost parameters |
| **Authentication System** | Dual-Token JWT Architecture via `jose` (`^6.2.17`): 15-min Access Token (HttpOnly Cookie) + 7-day Rotating Refresh Token (SHA-256 Hashed in MongoDB) |
| **CSRF Protection** | Custom HMAC-SHA256 Double-Submit Signed Cookie (`XSRF-TOKEN` cookie + `x-csrf-token` header) |
| **Checkout & Payments** | Cash on Delivery (COD) with Server-Side Idempotency (`OrderIdempotency` model) |
| **Catalog Scope** | 8 Sports Nutrition Products across 6 Categories with dynamic multi-flavor variants |
| **Frontend Port** | `5173` (Vite dev server: `http://localhost:5173`) |
| **Backend Port** | `5000` (Express API base: `http://localhost:5000/api/v1`) |

---

### Handbook Structure & Table of Contents

This preparation handbook is partitioned into 15 structured documents under `docs/viva/`:

```
docs/viva/
├── 00_START_HERE.md                 <-- (You are here) Overview, mindset & roadmap
├── 01_PROJECT_ARCHITECTURE.md        <-- Full file inventory, stack tree & high-level architecture
├── 02_REACT_JSX_AND_FORMS.md        <-- 22 React components, 10 forms audit, hooks, state & validation
├── 03_NODE_EXPRESS_BACKEND.md       <-- Express 5 server lifecycle, middleware pipeline & controllers
├── 04_MONGODB_MONGOOSE.md           <-- 11 Mongoose models, schemas, ER diagram & Compass guide
├── 05_JWT_AUTH_AND_SECURITY.md      <-- JWT tokens, Argon2id, CSRF double-submit, rotation & sessions
├── 06_COMPLETE_API_REFERENCE.md     <-- Complete 42-endpoint route matrix with payloads & codes
├── 07_POSTMAN_API_PRACTICAL.md      <-- Industry API testing: environments, CSRF sync, cookies & tests
├── 08_FEATURE_FLOW_DIAGRAMS.md      <-- 27 End-to-end trace journeys (UI -> React -> API -> DB -> UI)
├── 09_VIVA_QUESTION_BANK.md         <-- 130 categorized viva questions with examiner-ready answers
├── 10_CODE_WALKTHROUGH.md           <-- 30 real source snippets: "If examiner points here, say this"
├── 11_LIVE_DEMO_GUIDE.md            <-- Step-by-step 10-15 minute live viva presentation script
├── 12_PRACTICAL_EXERCISES.md        <-- 20 hands-on student drill exercises with expected outputs
├── 13_QUICK_REVISION.md             <-- 1-min/3-min/5-min pitches, 50 definitions, top 25 files & cheat sheet
├── 14_STUDY_PLAN.md                 <-- 7-Day structured preparation schedule + 2-Day emergency plan
└── ProNutrition_Postman_Collection.json <-- Importable Postman v2.1 collection for live demo
```

---

### Recommended Study Sequence

Depending on how much time you have before your examination, follow this recommended sequence:

```mermaid
flowchart TD
    A["00_START_HERE.md<br/>Orientation & Mindset"] --> B["01_PROJECT_ARCHITECTURE.md<br/>File Inventory & Stack Tree"]
    B --> C["02_REACT_JSX_AND_FORMS.md<br/>React 19 & 10 Forms Audit"]
    B --> D["03_NODE_EXPRESS_BACKEND.md<br/>Express 5 Server & Pipeline"]
    B --> E["04_MONGODB_MONGOOSE.md<br/>11 Schemas & Concurrency"]
    C & D & E --> F["05_JWT_AUTH_AND_SECURITY.md<br/>JWT, Cookies, Argon2id, CSRF"]
    F --> G["06_COMPLETE_API_REFERENCE.md<br/>42 Endpoints Matrix"]
    G --> H["07_POSTMAN_API_PRACTICAL.md<br/>Manual API Testing"]
    H --> I["08_FEATURE_FLOW_DIAGRAMS.md<br/>27 Feature Journeys"]
    I --> J["10_CODE_WALKTHROUGH.md<br/>30 Real Code Snippets"]
    J --> K["09_VIVA_QUESTION_BANK.md<br/>130 Question Bank"]
    K --> L["11_LIVE_DEMO_GUIDE.md<br/>15-Minute Live Script"]
    L --> M["13_QUICK_REVISION.md<br/>Last-Minute Cheat Sheet"]
```

#### If you have 7 Days:
- **Day 1:** `00_START_HERE` + `01_PROJECT_ARCHITECTURE` + Web Tech fundamentals.
- **Day 2:** `02_REACT_JSX_AND_FORMS` (React components, state, hooks, forms).
- **Day 3:** `03_NODE_EXPRESS_BACKEND` (Express 5 lifecycle, middleware, error handling).
- **Day 4:** `04_MONGODB_MONGOOSE` (Models, `$elemMatch` inventory, Compass queries).
- **Day 5:** `05_JWT_AUTH_AND_SECURITY` + `06_COMPLETE_API_REFERENCE` + `07_POSTMAN_API_PRACTICAL`.
- **Day 6:** `08_FEATURE_FLOW_DIAGRAMS` + `10_CODE_WALKTHROUGH` (30 code snippets).
- **Day 7:** `09_VIVA_QUESTION_BANK` + `11_LIVE_DEMO_GUIDE` + Mock viva rehearsal.

#### If you have 2 Days (Emergency Plan):
- **Day 1 Morning:** Read `13_QUICK_REVISION.md` (Pitches, definitions, cheat sheet).
- **Day 1 Afternoon:** Read `01_PROJECT_ARCHITECTURE.md` and `05_JWT_AUTH_AND_SECURITY.md`.
- **Day 1 Evening:** Practice Postman using `07_POSTMAN_API_PRACTICAL.md` and MongoDB Compass.
- **Day 2 Morning:** Study `10_CODE_WALKTHROUGH.md` (30 snippets) and `02_REACT_JSX_AND_FORMS.md`.
- **Day 2 Afternoon:** Review `09_VIVA_QUESTION_BANK.md` (Focus on Top 30 questions).
- **Day 2 Evening:** Rehearse the 10-minute demo script from `11_LIVE_DEMO_GUIDE.md`.

---

### Three Golden Rules for Your Viva

1. **Be Honest About Technical Tradeoffs:**
   - If an examiner asks: *"Is your JWT authentication 100% stateless?"* — **Do NOT say yes!**
   - Say: *"Our access tokens are stateless signed JWTs verified cryptographically without database lookup. However, for robust security, our refresh tokens, token family rotation, single-device JTI blacklisting, and logout-all token versions are statefully tracked in MongoDB collections (`refresh_tokens` and `revoked_tokens`). This hybrid model gives us fast stateless API authentication with complete administrative revocation capability."*
   - This answer will immediately distinguish you as an exceptional candidate!

2. **Always Point to Specific Files and Line Ranges:**
   - Don't speak in abstract concepts. When talking about inventory safety, say: *"In `backend/controllers/orderController.js` lines 397–416, we use an atomic `findOneAndUpdate` query with `$elemMatch` on `variants` to prevent overselling."*
   - When talking about CSRF, say: *"In `backend/middleware/csrf.js`, we use HMAC-SHA256 double-submit cookies with timing-safe comparison."*

3. **Demonstrate Working Systems with Confidence:**
   - Keep MongoDB Compass open to the `pronutrition` database.
   - Keep Postman open with the Pro Nutrition collection loaded.
   - Keep the Vite frontend running on `http://localhost:5173` and Express backend on `http://localhost:5000`.
   - When asked to prove a feature, show it in the browser UI, inspect the Network tab, show the Postman request, and verify the persisted document in MongoDB Compass!

Turn to [01_PROJECT_ARCHITECTURE.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/01_PROJECT_ARCHITECTURE.md) to begin your file-by-file architectural audit.
