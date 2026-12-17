# Pro Nutrition — Node.js & Express 5 Backend Architecture
## 03. Server Lifecycle, Middleware Pipeline, Request Processing & Controllers

---

### 1. Server Startup & Initialization Lifecycle

The Pro Nutrition backend is built with **Node.js (ES Modules)** and **Express 5** (`^5.2.1`). The entire server lifecycle is initiated and orchestrated inside `backend/server.js`.

```mermaid
sequenceDiagram
    autonumber
    participant Node as Node.js Runtime
    participant DotEnv as dotenv.config()
    participant JWTConfig as validateAuthConfig()
    participant DB as connectDB() (Mongoose)
    participant Express as Express 5 App
    participant Listen as app.listen(PORT: 5000)

    Node->>DotEnv: Load environment variables (.env)
    Node->>JWTConfig: Validate cryptographic secrets (length >= 32 in production)
    Node->>DB: Connect to MongoDB (mongodb://localhost:27017/pronutrition)
    DB-->>Node: Database connection established
    Node->>Express: Instantiate app and mount ordered middleware
    Express->>Listen: Start HTTP listener on port 5000
    Listen-->>Node: "Server is running on http://localhost:5000"
```

#### Step-by-Step Breakdown from `backend/server.js`:

1. **Environment Configuration (Line 17):**
   `dotenv.config()` reads key-value pairs from `backend/.env` and injects them into the global Node.js `process.env` object.

2. **Security Config Assertion (Line 20):**
   `validateAuthConfig()` in `backend/config/jwtConfig.js` runs immediately. In production mode, it prevents the server from starting if cryptographic secrets (`JWT_ACCESS_SECRET`, `CSRF_SECRET`) are missing, insecure, or shorter than 32 characters.

3. **Database Connection (Line 23):**
   `connectDB()` in `backend/config/db.js` invokes `mongoose.connect(process.env.MONGO_URI)`. If MongoDB is down or unreachable, it logs a critical error and executes `process.exit(1)`.

4. **Express App Instantiation (Line 25):**
   `const app = express();` initializes the Express application instance.

---

### 2. The Strict Middleware Pipeline Order

Express executes middleware sequentially in the exact order they are registered with `app.use()`. Order is critical for security and data availability.

```mermaid
flowchart TD
    REQ["Incoming HTTP Request"] --> MW1["1. Helmet: Security HTTP Headers"]
    MW1 --> MW2["2. CORS: Cross-Origin Resource Sharing & Allowed Headers"]
    MW2 --> MW3["3. express.json(): Request Body JSON Parser"]
    MW3 --> MW4["4. cookieParser(): Parse req.headers.cookie into req.cookies"]
    MW4 --> MW5["5. initCsrf: CSRF Cookie & Token Sync Middleware"]
    MW5 --> ROUTES["6. Router Hierarchy (/api/v1/auth, /products, etc.)"]
    ROUTES --> ROUTE_AUTH["Route-Level Middleware (rateLimiter, requireAuth, verifyCsrf)"]
    ROUTE_AUTH --> CTRL["Async Controller Action"]
    CTRL --> RES["HTTP Response (res.status().json())"]
    
    ROUTES -. Unmatched Route .-> H404["7. 404 Catch-All Handler"]
    CTRL -. Unhandled Error (next(err)) .-> HERR["8. Centralized errorHandler Middleware"]
```

#### Detailed Breakdown of Middleware Stages (`backend/server.js`):

##### 1. Security Headers — `helmet()` (Line 29)
Sets vital HTTP security response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Strict-Transport-Security`, `Content-Security-Policy`) to safeguard the API against cross-site scripting, clickjacking, and MIME-sniffing attacks.

##### 2. Cross-Origin Resource Sharing — `cors()` (Lines 32–48)
Enables secure communication between the Vite frontend (`http://localhost:5173` and `http://localhost:5174`) and Express backend:
```javascript
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
    credentials: true, // Mandatory: Allows browser to transmit HttpOnly cookies
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-csrf-token",
      "x-xsrf-token",
      "csrf-token",
      "x-idempotency-key",
      "idempotency-key"
    ],
    exposedHeaders: ["x-csrf-token", "x-xsrf-token", "x-idempotency-key"]
  })
);
```

##### 3. Body Parsing — `express.json()` (Line 51)
Parses incoming request streams with `Content-Type: application/json` into native JavaScript objects accessible via `req.body`.

##### 4. Cookie Parsing — `cookieParser()` (Line 54)
Parses the HTTP `Cookie` request header string into a structured dictionary accessible at `req.cookies`. This makes `pronutrition.access`, `pronutrition.refresh`, and `XSRF-TOKEN` easily readable.

##### 5. CSRF Initialization — `initCsrf` (Line 57)
Defined in `backend/middleware/csrf.js`. Automatically inspects incoming GET requests. If the client does not yet have a valid signed `XSRF-TOKEN` cookie, `initCsrf` generates an HMAC-signed token bound to the visitor (`guest` or `u_<userId>`) and issues it in the `XSRF-TOKEN` cookie.

##### 6. API Route Mounting (Lines 60–75)
Mounts the modular sub-routers:
- `/api/v1/auth` -> `authRoutes`
- `/api/v1/products` -> `productRoutes` (which internally mounts `/:slug/reviews` -> `reviewRoutes`)
- `/api/v1/cart` -> `cartRoutes`
- `/api/v1/wishlist` -> `wishlistRoutes`
- `/api/v1/orders` -> `orderRoutes`
- `/api/v1/user` -> `userRoutes`

##### 7. Clean 404 Handler (Lines 96–101)
Catches any request that does not match an existing route and returns a consistent JSON payload:
```javascript
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
});
```

##### 8. Centralized Error Handler — `errorHandler` (Line 104)
The terminal error-handling middleware (`(err, req, res, next)`). Catches all errors forwarded via `next(error)`:
```javascript
// backend/middleware/errorHandler.js:
export const errorHandler = (err, req, res, next) => {
  console.error(`[Error] ${err.name || "InternalError"}: ${err.message}`);

  // Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({
      success: false,
      message: `A record with that ${field} already exists.`
    });
  }

  // Mongoose Schema validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join(", ")
    });
  }

  // Fallback for unhandled server errors
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal server error"
  });
};
```

---

### 3. Route-Level Middleware Breakdown

In addition to global middleware, specific routes use specialized middleware:

#### 3.1 Authentication Enforcement — `requireAuth`
- **Source:** `backend/middleware/auth.js`
- **Role:** Extracts the signed JWT access token from `req.cookies["pronutrition.access"]` (or fallback `Authorization: Bearer <token>`).
- **Validations Performed:**
  1. Cryptographic HMAC-SHA256 signature and issuer/audience verification.
  2. Expiration check (`exp` claim). Returns `TOKEN_EXPIRED` (401) if expired.
  3. Single-device JTI blacklist check in `RevokedToken` collection.
  4. User existence check in `User` collection.
  5. Global session invalidation check (`user.tokenVersion === payload.tv`).
- **Context Injection:** Attaches authenticated user to `req.user` and `req.userId`.

#### 3.2 State-Changing CSRF Verification — `verifyCsrf`
- **Source:** `backend/middleware/csrf.js`
- **Role:** Protects all state-changing operations (POST, PUT, PATCH, DELETE).
- **Checks Performed:**
  1. Origin verification against authorized domains (`http://localhost:5173`, etc.).
  2. Double-submit token extraction from `req.cookies['XSRF-TOKEN']` and `req.headers['x-csrf-token']`.
  3. HMAC-SHA256 signature verification of both tokens.
  4. Constant-time equality comparison using `crypto.timingSafeEqual()`.
  5. Account binding check ensuring tokens issued to Account A cannot be replayed by Account B.

#### 3.3 Brute-Force Rate Limiting — `express-rate-limit`
- **Source:** `backend/middleware/rateLimiter.js`
- **Limiters Configured:**
  - `authLimiter`: Max 30 attempts per 15 minutes on `/register`, `/login`, `/refresh`.
  - `forgotPasswordLimiter`: Max 5 OTP requests per hour.
  - `verifyOtpLimiter`: Max 10 verification attempts per 15 minutes.

---

### 4. Anatomy of an Asynchronous Express Controller

All business logic is isolated inside asynchronous controller functions. Every controller function adheres to a strict standard pattern:

```javascript
// Typical Pro Nutrition Controller Pattern:
export const myControllerAction = async (req, res, next) => {
  try {
    // 1. Extract inputs from request (body, params, query, cookies, or req.user)
    const { someField } = req.body;
    const userId = req.user._id;

    // 2. Perform business logic & database queries
    const result = await MyModel.findOne({ user: userId, field: someField });
    if (!result) {
      return res.status(404).json({ success: false, message: "Resource not found" });
    }

    // 3. Return structured JSON response with appropriate HTTP status code
    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    // 4. Forward unhandled errors to centralized errorHandler
    next(error);
  }
};
```

#### Why `next(error)` Is Critical in Express:
If an error occurs inside an asynchronous function (e.g. database timeout or unexpected exception) and is not passed to `next(error)`, the request will hang indefinitely until the client times out. In Express 5, unhandled promise rejections are automatically passed to error handlers, but using `try { ... } catch (error) { next(error); }` remains the industry best practice for explicit control.

---

### 5. Key Express Objects Examined for Viva

| Object / Property | Type | Project Source Usage |
| :--- | :--- | :--- |
| `req.body` | Object | Parsed JSON payload submitted by client (e.g. `req.body.shippingAddress` in `orderController.js`) |
| `req.cookies` | Object | Parsed cookies (e.g. `req.cookies["pronutrition.access"]` in `auth.js`) |
| `req.params` | Object | Named route parameters extracted from URL pattern (e.g. `req.params.slug` in `productController.js`, `req.params.orderNumber` in `orderController.js`) |
| `req.query` | Object | URL query string parameters (e.g. `req.query.category`, `req.query.search`, `req.query.sort` in `productController.js`) |
| `req.headers` | Object | Incoming HTTP headers (e.g. `req.headers["x-csrf-token"]`, `req.headers["x-idempotency-key"]`) |
| `req.user` | Document | Mongoose User document injected by `requireAuth` middleware for downstream controllers |
| `res.status(code)` | Method | Sets HTTP response status code (e.g. 200, 201, 400, 401, 403, 404, 409, 422, 500) |
| `res.json(payload)`| Method | Serializes object to JSON string, sets `Content-Type: application/json; charset=utf-8`, and sends response |
| `res.cookie(name, val, opts)` | Method | Appends `Set-Cookie` header with security flags (`httpOnly`, `secure`, `sameSite`, `path`, `maxAge`) |
| `res.clearCookie(name, opts)` | Method | Instructs browser to delete cookie by issuing an expired `Set-Cookie` header |

Turn to [04_MONGODB_MONGOOSE.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/04_MONGODB_MONGOOSE.md) to explore the 11 Mongoose database models, atomic `$elemMatch` inventory queries, and MongoDB Compass practical guide.
