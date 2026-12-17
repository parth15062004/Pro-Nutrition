# Pro Nutrition — Real Code Walkthroughs
## 10. "If the Examiner Points to This Code, What Should I Say?" (30 Real Snippets)

---

### Snippet 1: Atomic Inventory Decrement with `$elemMatch`
- **File:** `backend/controllers/orderController.js` (lines 397–416)
- **Code:**
```javascript
const updatedProduct = await Product.findOneAndUpdate(
  {
    _id: item.product,
    isActive: true,
    stock: { $gte: item.quantity },
    variants: {
      $elemMatch: {
        sku: item.variantSku,
        stock: { $gte: item.quantity }
      }
    }
  },
  {
    $inc: {
      stock: -item.quantity,
      "variants.$.stock": -item.quantity
    }
  },
  { returnDocument: "after", new: true }
);
```
- **Line-by-Line Explanation:**
  - `Product.findOneAndUpdate(...)`: Executes an atomic query and update on the MongoDB collection.
  - `stock: { $gte: item.quantity }`: Ensures the overall product aggregate inventory is sufficient.
  - `variants: { $elemMatch: { sku: ..., stock: { $gte: ... } } }`: Guarantees that the variant SKU and the available stock condition match the **exact same array element**.
  - `$inc: { ... }`: Atomically decrements aggregate stock and the matched variant's stock via the positional operator `$`.
- **Underlying Concept:** MongoDB atomic concurrency and subdocument array filtering.
- **Why It Is Necessary:** Prevents race conditions and overselling when multiple shoppers purchase the final available variant simultaneously.
- **What Happens If Removed:** Variant inventory would oversell, or an update using separate array conditions could decrement the wrong variant!
- **Examiner Follow-Up Question:** *"What does `returnDocument: 'after'` do?"*
  *Answer:* It tells Mongoose to return the updated document reflecting the new stock, rather than the original document before decrement.

---

### Snippet 2: JWT Access Token Generation with Standard Claims
- **File:** `backend/services/tokenService.js` (lines 30–42)
- **Code:**
```javascript
const token = await new jose.SignJWT({
  sub: userId,
  role,
  tv: tokenVersion
})
  .setProtectedHeader({ alg: "HS256", typ: "JWT" })
  .setIssuedAt()
  .setIssuer("pronutrition-api")
  .setAudience("pronutrition-client")
  .setExpirationTime("15m")
  .setJti(crypto.randomUUID())
  .sign(accessKey);
```
- **Line-by-Line Explanation:**
  - `new jose.SignJWT({ sub, role, tv })`: Creates a JWT builder embedding non-sensitive authorization claims.
  - `.setProtectedHeader({ alg: "HS256", typ: "JWT" })`: Specifies HMAC-SHA256 signing algorithm.
  - `.setIssuedAt()`: Stamps current creation Unix timestamp (`iat`).
  - `.setIssuer()` & `.setAudience()`: Defines `iss` and `aud` for recipient domain validation.
  - `.setExpirationTime("15m")`: Establishes standard 15-minute lifespan.
  - `.setJti(crypto.randomUUID())`: Attaches unique UUID identifier for single-device revocation.
  - `.sign(accessKey)`: Signs token cryptographically using the binary secret key.
- **Concept:** RFC 7519 JSON Web Token signing with `jose`.
- **Why Necessary:** Provides stateless client authorization for protected endpoints.
- **What Happens If Removed:** Users cannot authenticate or access protected endpoints.
- **Follow-Up Question:** *"Why not include user's email in the payload?"*
  *Answer:* To practice data minimization. JWT payloads are only Base64-encoded, so omitting emails prevents unnecessary exposure of PII (Personally Identifiable Information).

---

### Snippet 3: JWT Verification & Revocation Check in Middleware
- **File:** `backend/middleware/auth.js` (lines 27–47)
- **Code:**
```javascript
const verification = await verifyAccessToken(token);
if (!verification.valid) {
  return res.status(401).json({
    success: false,
    code: verification.expired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
    message: verification.expired
      ? "Access token has expired. Please refresh your session."
      : "Invalid authentication token. Please log in again."
  });
}

const { payload } = verification;

if (payload.jti && (await isAccessTokenRevoked(payload.jti))) {
  return res.status(401).json({
    success: false,
    code: "TOKEN_REVOKED",
    message: "Session has been invalidated. Please log in again."
  });
}
```
- **Line-by-Line Explanation:**
  - `verifyAccessToken(token)`: Validates cryptographic signature, issuer, audience, and expiration.
  - `verification.expired`: Distinguishes between normal expiration (triggering silent refresh) and tampered tokens.
  - `isAccessTokenRevoked(payload.jti)`: Queries `RevokedToken` collection to check if this token was logged out.
- **Concept:** Express middleware request interception & token blacklisting.
- **Why Necessary:** Guarantees that revoked access tokens cannot be reused even if their 15-minute timer has not elapsed.
- **What Happens If Removed:** Logged-out users could continue accessing protected APIs until the 15-minute token expired.
- **Follow-Up Question:** *"Does querying `RevokedToken` make this request stateful?"*
  *Answer:* Yes, it is a lightweight blacklist query, but because `revoked_tokens` only holds active JTIs (auto-purged via TTL), the collection is tiny and indexed in memory.

---

### Snippet 4: Password Hashing with Argon2id
- **File:** `backend/controllers/authController.js` (lines 58–60)
- **Code:**
```javascript
const passwordHash = await argon2.hash(password, {
  type: argon2.argon2id
});
```
- **Line-by-Line Explanation:**
  - `argon2.hash()`: Generates a cryptographically secure salt, runs memory-hard iterations, and produces an encoded Argon2id string.
  - `type: argon2.argon2id`: Explicitly selects the hybrid Argon2 variant combining Argon2d and Argon2i.
- **Concept:** One-way cryptographic password hashing.
- **Why Necessary:** Protects passwords against GPU and rainbow table attacks.
- **What Happens If Removed:** Passwords stored in plain text or using outdated MD5/SHA1 would be compromised in a database leak.
- **Follow-Up Question:** *"Why Argon2id instead of bcrypt?"*
  *Answer:* Bcrypt is computationally expensive for CPUs but lacks memory-hardness, making it vulnerable to custom ASIC and GPU cracking clusters. Argon2id requires significant RAM, rendering parallel GPU attacks cost-prohibitive.

---

### Snippet 5: Constant-Time CSRF Double-Submit Verification
- **File:** `backend/middleware/csrf.js` (lines 232–243)
- **Code:**
```javascript
const isMatch =
  typeof clientToken === "string" &&
  cookieToken.length === clientToken.length &&
  crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(clientToken));

if (!isMatch) {
  return res.status(403).json({
    success: false,
    code: "CSRF_TOKEN_MISMATCH",
    message: "Invalid CSRF token. Request rejected."
  });
}
```
- **Line-by-Line Explanation:**
  - Validates that the client header token is a string and matches the byte length of the cookie token.
  - `crypto.timingSafeEqual()`: Compares raw byte buffers in constant time regardless of where bytes differ.
  - Returns `403 Forbidden` if tokens do not match.
- **Concept:** Timing attack mitigation in CSRF verification.
- **Why Necessary:** Standard `===` string comparison leaks character positions via execution duration.
- **What Happens If Removed:** Attackers could measure subtle microsecond response differences to deduce valid CSRF tokens byte-by-byte.
- **Follow-Up Question:** *"Where does `cookieToken` come from?"*
  *Answer:* From `req.cookies['XSRF-TOKEN']`, set by `initCsrf` middleware.

---

### Snippet 6: Compound Unique Index for Single Review Enforcement
- **File:** `backend/models/Review.js` (lines 58–59)
- **Code:**
```javascript
reviewSchema.index({ user: 1, product: 1 }, { unique: true });
```
- **Line-by-Line Explanation:**
  - Declares a compound index on the `user` ObjectId and `product` ObjectId.
  - `{ unique: true }`: Instructs MongoDB's B-tree index engine to reject any document insertion where the `(user, product)` tuple already exists.
- **Concept:** Database-level uniqueness constraints.
- **Why Necessary:** Prevents a single customer from spamming multiple ratings on the same product.
- **What Happens If Removed:** Concurrency bugs or rapid double-clicks could allow duplicate reviews from the same account.
- **Follow-Up Question:** *"What error code does MongoDB return if this unique index is violated?"*
  *Answer:* MongoDB returns error code `11000` (E11000 duplicate key error).

---

### Snippet 7: Partial Index for In-Progress Checkout Concurrency
- **File:** `backend/models/OrderIdempotency.js` (lines 53–57)
- **Code:**
```javascript
orderIdempotencySchema.index(
  { user: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "in_progress" } }
);
```
- **Line-by-Line Explanation:**
  - Creates a compound index on `user` and `status`.
  - `partialFilterExpression`: Applies the uniqueness constraint **only** to documents where `status === "in_progress"`.
- **Concept:** MongoDB partial unique indexes.
- **Why Necessary:** Guarantees that an account can have at most **one** checkout actively processing at any given millisecond, while permitting unlimited completed historical records (`status: "completed"`).
- **What Happens If Removed:** Parallel rapid checkout requests could execute concurrently, causing race conditions in stock reservation.
- **Follow-Up Question:** *"Why not make `{ user: 1, idempotencyKey: 1 }` the only index?"*
  *Answer:* `{ user: 1, idempotencyKey: 1 }` prevents the same key from being reused, but the partial index prevents *different* keys from running concurrently for the same user!

---

### Snippet 8: TTL Index for Automatic Token Purging
- **File:** `backend/models/RefreshToken.js` (lines 57–58)
- **Code:**
```javascript
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```
- **Line-by-Line Explanation:**
  - Sets an index on the `expiresAt` date field.
  - `expireAfterSeconds: 0`: Tells MongoDB’s background TTL monitor thread (which runs once every 60 seconds) to delete documents as soon as `expiresAt <= currentDate`.
- **Concept:** MongoDB Time-To-Live (TTL) automatic document expiration.
- **Why Necessary:** Automatically purges expired refresh tokens, keeping the collection compact without cron jobs.
- **What Happens If Removed:** Expired tokens would accumulate indefinitely, increasing storage requirements.
- **Follow-Up Question:** *"Does the document delete at the exact second it expires?"*
  *Answer:* No, MongoDB's background TTL thread wakes up every 60 seconds, so documents are purged within approximately 0 to 60 seconds of expiration.

---

### Snippet 9: Virtual Property Mapping `id` to `slug`
- **File:** `backend/models/Product.js` (lines 278–282)
- **Code:**
```javascript
productSchema.virtual("id").get(function () {
  return this.slug;
});
```
- **Line-by-Line Explanation:**
  - Defines a virtual getter property on the Mongoose schema named `id`.
  - When accessed as `product.id`, it dynamically returns `this.slug`.
- **Concept:** Mongoose virtual properties.
- **Why Necessary:** Frontend React components look for `product.id` for navigation and keys; this provides seamless compatibility without duplicating the slug string in MongoDB storage.
- **What Happens If Removed:** `product.id` would return `undefined` in frontend components that expect it.
- **Follow-Up Question:** *"Are virtual properties stored in MongoDB BSON on disk?"*
  *Answer:* No, virtual properties exist purely in JavaScript memory and are never persisted to disk.

---

### Snippet 10: Sanitizing Output via `toSafeObject()`
- **File:** `backend/models/User.js` (lines 127–139)
- **Code:**
```javascript
userSchema.methods.toSafeObject = function () {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    mobile: this.mobile,
    address: this.address,
    addresses: this.addresses || [],
    role: this.role,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};
```
- **Line-by-Line Explanation:**
  - Attaches an instance method to all User documents.
  - Constructs and returns a whitelist object explicitly omitting `passwordHash` and `tokenVersion`.
- **Concept:** Mongoose instance methods and data sanitization.
- **Why Necessary:** Prevents accidental exposure of password hashes in JSON API responses.
- **What Happens If Removed:** A developer returning `res.json({ user })` might inadvertently leak the Argon2id hash.
- **Follow-Up Question:** *"Why not just use Mongoose projection `.select('-passwordHash')`?"*
  *Answer:* We use both as defense-in-depth: `.select('-passwordHash')` skips reading it from disk, while `toSafeObject()` guarantees that even if loaded into memory, it is never serialized in the response!

---

### Snippet 11: Express Centralized Error Handler
- **File:** `backend/middleware/errorHandler.js` (lines 7–27)
- **Code:**
```javascript
if (err.code === 11000) {
  const field = Object.keys(err.keyValue || {})[0] || "field";
  return res.status(409).json({
    success: false,
    message: `A record with that ${field} already exists.`
  });
}

if (err.name === "ValidationError") {
  const messages = Object.values(err.errors).map((e) => e.message);
  return res.status(400).json({
    success: false,
    message: messages.join(", ")
  });
}
```
- **Line-by-Line Explanation:**
  - Checks if error code is `11000` (MongoDB unique index violation) and returns a clean `409 Conflict`.
  - Checks if error name is `ValidationError` (Mongoose schema failure) and formats individual field errors into a `400 Bad Request`.
- **Concept:** Centralized error formatting in Express.
- **Why Necessary:** Translates raw database exceptions into user-friendly JSON messages without leaking server stack traces.
- **What Happens If Removed:** Unhandled errors return generic 500 HTML error pages.
- **Follow-Up Question:** *"What are the 4 arguments required for Express error middleware?"*
  *Answer:* `(err, req, res, next)`.

---

### Snippet 12: Controlled Input with Error Highlighting
- **File:** `src/components/CheckoutModal.jsx` (lines 530–544)
- **Code:**
```jsx
<input
  id="shipping-name"
  type="text"
  className={`checkout-input ${validationErrors.name ? 'input-error' : ''}`}
  value={shippingAddress.name}
  onChange={(e) => handleInputChange('name', e.target.value)}
  placeholder="e.g. John Doe"
  disabled={isSubmitting}
/>
{validationErrors.name && (
  <span className="checkout-field-error">{validationErrors.name}</span>
)}
```
- **Line-by-Line Explanation:**
  - `value={shippingAddress.name}`: Binds input to React state.
  - `onChange={(e) => ...}`: Updates state on each keystroke.
  - Dynamic `className`: Appends `.input-error` (red border) when validation fails.
  - `disabled={isSubmitting}`: Disables field during submission to prevent modifications.
  - `{validationErrors.name && ...}`: Conditionally renders error text.
- **Concept:** Controlled form components and accessible error presentation.
- **Why Necessary:** Provides real-time feedback and enforces client validation.
- **What Happens If Removed:** The form becomes uncontrolled; users would have no visual indication of invalid inputs.
- **Follow-Up Question:** *"Why is `htmlFor="shipping-name"` on the label?"*
  *Answer:* It links the label to the input's `id`, ensuring that clicking the label focuses the input and allowing screen readers to announce the label text.

---

### Snippet 13: Theme Switching with `data-theme` and `localStorage`
- **File:** `src/App.jsx` (lines 343–358)
- **Code:**
```javascript
const [theme, setTheme] = useState(() => {
  try {
    return localStorage.getItem('apro_theme') || 'light';
  } catch {
    return 'light';
  }
});

useEffect(() => {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem('apro_theme', theme);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}, [theme]);
```
- **Line-by-Line Explanation:**
  - `useState(() => ...)`: Lazy initializer reading saved theme preference from `localStorage`.
  - `document.documentElement.setAttribute('data-theme', theme)`: Sets attribute on `<html>` tag.
  - `localStorage.setItem('apro_theme', theme)`: Persists user preference across page reloads.
- **Concept:** DOM attribute manipulation, `localStorage` persistence, and CSS token scoping.
- **Why Necessary:** Enables instant theme switching that persists across browser sessions.
- **What Happens If Removed:** The site would reset to default light mode on every page refresh.
- **Follow-Up Question:** *"Why wrap `localStorage` access in `try/catch`?"*
  *Answer:* In privacy modes (incognito, iframe sandboxes, disabled cookies), accessing `localStorage` throws a security DOMException. The `try/catch` prevents the app from crashing.

---

### Snippet 14: Memoizing Catalog Filtering with `useMemo`
- **File:** `src/App.jsx` (lines 112–130)
- **Code:**
```javascript
const filteredProducts = useMemo(() => {
  return products.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSearch = !searchQuery || 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.flavor.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });
}, [products, selectedCategory, searchQuery]);
```
- **Line-by-Line Explanation:**
  - `useMemo(() => ..., [deps])`: Recalculates `filteredProducts` only when `products`, `selectedCategory`, or `searchQuery` change.
  - Performs case-insensitive matching across product name and flavor.
- **Concept:** React performance optimization and derived state memoization.
- **Why Necessary:** Avoids re-running array filtering on unrelated component re-renders (like theme changes or toast updates).
- **What Happens If Removed:** The filter loop would run on every single render cycle of `AppContent`.
- **Follow-Up Question:** *"What happens if you omit `searchQuery` from the dependency array?"*
  *Answer:* The filtered list would become stale and fail to update when the user types in the search box.

---

### Snippet 15: Stable Idempotency Key Ref in Checkout
- **File:** `src/components/CheckoutModal.jsx` (lines 55–63)
- **Code:**
```javascript
const idempotencyKeyRef = useRef(null);

useEffect(() => {
  if (isOpen && !confirmedOrder) {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
  }
}, [isOpen, confirmedOrder]);
```
- **Line-by-Line Explanation:**
  - `useRef(null)`: Creates a ref object whose `.current` property survives component renders without triggering a re-render.
  - `generateIdempotencyKey()`: Generates a stable UUID v4 when the modal opens.
- **Concept:** `useRef` for non-rendering mutable state.
- **Why Necessary:** Guarantees that the exact same idempotency key is sent during network retries of the same checkout attempt.
- **What Happens If Removed:** If stored in regular state, every re-render could generate a new key, defeating duplicate order protection!
- **Follow-Up Question:** *"When is `idempotencyKeyRef.current` rotated?"*
  *Answer:* When the customer deliberately modifies a shipping address field or selects a different saved address, because modifying the payload represents a new distinct transaction attempt.

---

### Snippet 16: Silent Token Refresh via API Interceptor
- **File:** `src/services/authService.js` (lines 35–55)
- **Code:**
```javascript
if (response.status === 401 && !options._retry) {
  options._retry = true;
  try {
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "x-csrf-token": getCsrfTokenFromCookie() },
      credentials: "include"
    });
    if (refreshRes.ok) {
      return await fetch(url, options); // Replay original request
    }
  } catch (refreshErr) {
    // Refresh failed -> redirect to login
  }
}
```
- **Line-by-Line Explanation:**
  - Detects `401 Unauthorized` on an initial request.
  - `options._retry = true`: Failsafe flag preventing infinite retry loops.
  - Issues `POST /api/v1/auth/refresh` sending the HttpOnly refresh token cookie.
  - If refresh succeeds, replays the original failed request with updated credentials.
- **Concept:** Transparent client-side token renewal.
- **Why Necessary:** Keeps user logged in continuously without interrupting their checkout or browsing.
- **What Happens If Removed:** Users would be logged out abruptly every 15 minutes.
- **Follow-Up Question:** *"What happens if the refresh request also returns 401?"*
  *Answer:* The refresh token is expired or revoked; the interceptor catches this and directs the user to log in again.

---

### Snippet 17: Multi-Device Logout via `tokenVersion`
- **File:** `backend/controllers/authController.js` (lines 483–485)
- **Code:**
```javascript
await RefreshToken.updateMany(
  { user: userId, revoked: false },
  { $set: { revoked: true, revokedAt: new Date(), revocationReason: "logout_all" } }
);

await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
```
- **Line-by-Line Explanation:**
  - Revokes all active refresh tokens in MongoDB for this user.
  - `$inc: { tokenVersion: 1 }`: Increments user's token version integer in the `User` collection.
- **Concept:** Global token invalidation without storing access token blacklists.
- **Why Necessary:** Instantly invalidates all active JWT access tokens across all phones, tablets, and computers.
- **What Happens If Removed:** Other devices would remain authenticated until their 15-minute access tokens naturally expired.
- **Follow-Up Question:** *"How does `requireAuth` know the access token is invalid?"*
  *Answer:* `requireAuth` compares `payload.tv` from the token against `user.tokenVersion` in the database. If `payload.tv < user.tokenVersion`, it rejects the request with `TOKEN_REVOKED`.

---

### Snippet 18: Scoped Cookie Options for Refresh Token
- **File:** `backend/config/jwtConfig.js` (lines 96–102)
- **Code:**
```javascript
export const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: REFRESH_TOKEN_MAX_AGE_MS
});
```
- **Line-by-Line Explanation:**
  - `httpOnly: true`: Inaccessible to client JavaScript.
  - `secure: isProduction()`: Only sent over HTTPS in production.
  - `path: "/api/v1/auth"`: **Crucial:** Scopes cookie delivery strictly to auth endpoints.
  - `maxAge`: 7 days in milliseconds.
- **Concept:** Cookie path scoping for defense-in-depth.
- **Why Necessary:** Prevents the browser from sending the high-privilege refresh token on product browsing or cart requests, reducing attack surface.
- **What Happens If Removed:** The refresh token would be transmitted on every single API request.
- **Follow-Up Question:** *"Why is `path` on access token `'/'` while refresh token is `'/api/v1/auth'`?"*
  *Answer:* Access tokens are needed to authorize requests across all routes (`/products`, `/cart`, `/orders`), whereas refresh tokens are only needed at `/api/v1/auth/refresh`.

---

### Snippet 19: Compensating Rollback in Checkout
- **File:** `backend/controllers/orderController.js` (lines 429–448)
- **Code:**
```javascript
if (deductionFailed) {
  for (const item of deductedItems) {
    try {
      await Product.updateOne(
        { _id: item.product, variants: { $elemMatch: { sku: item.variantSku } } },
        { $inc: { stock: item.quantity, "variants.$.stock": item.quantity } }
      );
    } catch (rbErr) {
      console.error("Critical: Stock rollback failure:", rbErr.message);
    }
  }
}
```
- **Line-by-Line Explanation:**
  - Checks if deduction failed on item $N$ of a multi-item cart.
  - Iterates backwards through already-deducted items $1$ to $N-1$.
  - Restores stock atomically using `$inc` with positive quantity.
- **Concept:** Compensating transactions / Saga pattern for distributed consistency without two-phase commit.
- **Why Necessary:** Ensures all-or-nothing stock deduction when buying multiple items.
- **What Happens If Removed:** If item 2 is out of stock, item 1's stock would remain decremented, leaking inventory!
- **Follow-Up Question:** *"Why not use MongoDB multi-document transactions?"*
  *Answer:* Standard transactions require a replica set. Compensating rollbacks work reliably on standalone MongoDB servers.

---

### Snippet 20: Verified Review Eligibility Check
- **File:** `backend/controllers/reviewController.js` (lines 75–95)
- **Code:**
```javascript
const qualifyingOrder = await Order.findOne({
  user: req.user._id,
  status: { $in: ["placed", "processing", "shipped", "delivered"] },
  $or: [
    { "items.product": product._id },
    { "items.productSlug": product.slug }
  ]
});

const isVerified = Boolean(qualifyingOrder);
```
- **Line-by-Line Explanation:**
  - Queries `Order` collection for an order belonging to this customer.
  - Ensures order status represents an active or completed purchase (not cancelled).
  - Checks if order contains the product by `ObjectId` or `slug`.
- **Concept:** Cross-collection relational integrity verification.
- **Why Necessary:** Prevents fake reviews by confirming authentic customer purchase history.
- **What Happens If Removed:** Anyone could claim to be a verified buyer.
- **Follow-Up Question:** *"Why check both `items.product` and `items.productSlug`?"*
  *Answer:* For backward compatibility with both historical order snapshots and live ObjectId references.

---

### Snippet 21: Express Brute-Force Rate Limiting
- **File:** `backend/middleware/rateLimiter.js` (lines 6–15)
- **Code:**
```javascript
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again after 15 minutes."
  }
});
```
- **Line-by-Line Explanation:**
  - `windowMs`: Sets 15-minute sliding window.
  - `max: 30`: Limits requests from a single IP to 30.
  - `standardHeaders: true`: Returns `RateLimit-*` standard headers.
- **Concept:** Application-layer rate limiting.
- **Why Necessary:** Throttles automated password-guessing bots.
- **What Happens If Removed:** Attackers could run dictionary attacks against `/api/v1/auth/login`.
- **Follow-Up Question:** *"What HTTP status code does `express-rate-limit` return when exceeded?"*
  *Answer:* `429 Too Many Requests`.

---

### Snippet 22: Mongoose Timestamps Option
- **File:** `backend/models/Order.js` (lines 201–203)
- **Code:**
```javascript
{
  timestamps: true
}
```
- **Line-by-Line Explanation:**
  - Option passed to Mongoose schema constructor.
  - Automatically adds and maintains `createdAt` and `updatedAt` Date fields on every document.
- **Concept:** Mongoose schema options.
- **Why Necessary:** Provides accurate audit timestamps for order sorting and tracking.
- **What Happens If Removed:** Developers would have to manually update `Date.now()` on every write.
- **Follow-Up Question:** *"Can `createdAt` be modified by updates?"*
  *Answer:* No, Mongoose automatically locks `createdAt` after document creation and only updates `updatedAt`.

---

### Snippet 23: Context Custom Hook Safety Check
- **File:** `src/context/CartContext.jsx` (lines 432–436)
- **Code:**
```javascript
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
```
- **Line-by-Line Explanation:**
  - Consumes `CartContext` using `useContext`.
  - Checks if `context` is undefined (meaning component is rendered outside `<CartProvider>`).
  - Throws an informative error immediately.
- **Concept:** Fail-fast custom hook pattern.
- **Why Necessary:** Prevents cryptic `Cannot read properties of undefined` runtime crashes if a component is mispositioned.
- **What Happens If Removed:** Code attempting `useCart()` outside the provider would fail silently or crash later.
- **Follow-Up Question:** *"Where is `CartProvider` wrapped in this project?"*
  *Answer:* In `src/App.jsx`, wrapping `AppContent`.

---

### Snippet 24: Express CORS Configuration for Credentials
- **File:** `backend/server.js` (lines 33–47)
- **Code:**
```javascript
cors({
  origin: ["http://localhost:5173", "http://localhost:5174"],
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type", "Authorization", "x-csrf-token", "x-idempotency-key"
  ]
})
```
- **Line-by-Line Explanation:**
  - `origin`: Whitelists Vite development ports.
  - `credentials: true`: **Crucial:** Instructs browser to transmit cookies across origins.
  - `allowedHeaders`: Authorizes custom headers (`x-csrf-token`, `x-idempotency-key`).
- **Concept:** W3C CORS preflight and credentials specification.
- **Why Necessary:** Without `credentials: true`, browsers refuse to send or receive `HttpOnly` cookies across different ports (`5173` to `5000`).
- **What Happens If Removed:** Login would succeed on server, but browser would discard the authentication cookies!
- **Follow-Up Question:** *"Can you use `origin: '*'` when `credentials: true`?"*
  *Answer:* No! The CORS specification explicitly forbids wildcard `*` origins when `credentials: true` is enabled for security reasons.

---

### Snippet 25: Photographic Asset Fallback Logic
- **File:** `src/components/ProductImage.jsx` (lines 45–60)
- **Code:**
```jsx
{imageError ? (
  <ProductVisual visual={product.visual} className={className} />
) : (
  <img
    src={productImageWebp}
    alt={alt || product.name}
    loading="lazy"
    onError={() => setImageError(true)}
    className={`product-photo ${imageLoaded ? 'loaded' : 'loading'}`}
  />
)}
```
- **Line-by-Line Explanation:**
  - `onError={() => setImageError(true)}`: Captures 404 or image load failures.
  - Falls back to rendering `<ProductVisual />` (algorithmic SVG tub/bottle).
  - `loading="lazy"`: Defers offscreen image loading to improve page load speed.
- **Concept:** Defensive UI design and graceful asset degradation.
- **Why Necessary:** Guarantees that broken image paths never show broken browser image icons to customers.
- **What Happens If Removed:** Broken images would show blank squares.
- **Follow-Up Question:** *"What format does `productImageWebp` use?"*
  *Answer:* Google WebP, providing superior compression compared to traditional JPEG.

---

### Snippet 26: Escape Key & Modal Accessibility Listener
- **File:** `src/components/AuthModal.jsx` (lines 66–82)
- **Code:**
```javascript
useEffect(() => {
  if (!isAuthModalOpen) return;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeAuthModal();
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => {
    window.removeEventListener('keydown', handleKeyDown);
  };
}, [isAuthModalOpen, closeAuthModal]);
```
- **Line-by-Line Explanation:**
  - Listens to global `keydown` events when modal is open.
  - Closes modal on `Escape` key press.
  - Cleanup function removes event listener when modal unmounts.
- **Concept:** WAI-ARIA modal dialog keyboard accessibility.
- **Why Necessary:** Adheres to keyboard navigation standards for accessible web applications.
- **What Happens If Removed:** Keyboard-only users could not dismiss the modal without tabbing to the close button.
- **Follow-Up Question:** *"Why check `if (!isAuthModalOpen) return;` at the top?"*
  *Answer:* Avoids attaching unnecessary event listeners to the window when the modal is closed.

---

### Snippet 27: Argon2 OTP Verification with Maximum Attempts
- **File:** `backend/controllers/authController.js` (lines 593–617)
- **Code:**
```javascript
if (otpRecord.attempts >= 5) {
  otpRecord.used = true;
  await otpRecord.save();
  return res.status(400).json({
    success: false,
    message: "Maximum verification attempts exceeded. Please request a new code."
  });
}

const isMatch = await argon2.verify(otpRecord.otpHash, otp);
if (!isMatch) {
  otpRecord.attempts += 1;
  await otpRecord.save();
  return res.status(400).json({ success: false, message: "Invalid verification code." });
}
```
- **Line-by-Line Explanation:**
  - Checks if attempts exceed 5; if so, invalidates code (`used: true`).
  - Verifies submitted 6-digit OTP against Argon2id hash.
  - Increments failure counter on mismatch.
- **Concept:** Account takeover defense on OTP flows.
- **Why Necessary:** Prevents attackers from brute-forcing the 1,000,000 possible 6-digit combinations.
- **What Happens If Removed:** An attacker could automate 1 million requests in minutes and reset any customer's password.
- **Follow-Up Question:** *"How long is the OTP valid?"*
  *Answer:* 10 minutes, enforced by both an `expiresAt` check and a MongoDB TTL index.

---

### Snippet 28: Cart Deduplication on Adding Items
- **File:** `backend/controllers/cartController.js` (lines 145–165)
- **Code:**
```javascript
const existingItemIndex = cart.items.findIndex(
  (it) => it.product.toString() === productId && it.variantSku === variantSku
);

if (existingItemIndex > -1) {
  cart.items[existingItemIndex].quantity += quantity;
} else {
  cart.items.push({ product: productId, variantSku, quantity });
}
await cart.save();
```
- **Line-by-Line Explanation:**
  - Checks if the user already has this specific product AND variant SKU in their cart.
  - If present, increments existing item quantity.
  - If absent, pushes a new cart item subdocument.
- **Concept:** In-memory subdocument array deduplication.
- **Why Necessary:** Prevents multiple duplicate rows for the same product variant in the cart.
- **What Happens If Removed:** Adding the same Whey Chocolate 1kg tub twice would create two separate line items.
- **Follow-Up Question:** *"Why compare `productId` using `.toString()`?"*
  *Answer:* Because `it.product` is a MongoDB `ObjectId` instance, and comparing two ObjectIds with `===` compares object memory references rather than hex strings!

---

### Snippet 29: Deterministic Order Payload Fingerprinting
- **File:** `backend/controllers/orderController.js` (lines 81–101)
- **Code:**
```javascript
const computePayloadHash = (items, address) => {
  const canonical = {
    items: items
      .map((it) => ({ variantSku: it.variantSku, quantity: it.quantity, price: it.price }))
      .sort((a, b) => a.variantSku.localeCompare(b.variantSku)),
    shippingAddress: {
      name: address.name.toLowerCase().trim(),
      street: address.street.toLowerCase().trim(),
      pincode: address.pincode.trim()
    }
  };
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
};
```
- **Line-by-Line Explanation:**
  - Sorts items deterministically by SKU so order of items does not affect hash.
  - Normalizes address strings (lowercase, trimmed).
  - Generates SHA-256 digest representing the unique transaction fingerprint.
- **Concept:** Cryptographic payload canonicalization and hashing.
- **Why Necessary:** Detects if a client attempts to reuse an idempotency key with a materially different cart or address.
- **What Happens If Removed:** An attacker could submit an order for a ₹10,000 cart using the key of an already-paid ₹500 order.
- **Follow-Up Question:** *"What status code is returned if `payloadHash` does not match the key?"*
  *Answer:* `422 Unprocessable Entity` ("Idempotency key reuse with mismatched request payload").

---

### Snippet 30: Express 5 Unmatched Route 404 Handler
- **File:** `backend/server.js` (lines 96–101)
- **Code:**
```javascript
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
});
```
- **Line-by-Line Explanation:**
  - Catch-all middleware placed after all route definitions.
  - Receives any unhandled HTTP method and path combination.
  - Returns structured JSON with status `404 Not Found`.
- **Concept:** Terminal fallback routing in Express.
- **Why Necessary:** Ensures API clients receive predictable JSON error objects rather than default HTML 404 responses.
- **What Happens If Removed:** Express returns standard HTML `Cannot GET /api/v1/invalid-route`.
- **Follow-Up Question:** *"Why must this middleware be placed AFTER all route definitions?"*
  *Answer:* Because Express matches middleware top-to-bottom; placing it before routes would intercept and block all legitimate API endpoints!

Turn to [11_LIVE_DEMO_GUIDE.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/11_LIVE_DEMO_GUIDE.md) for the 10–15 minute live viva presentation script.
