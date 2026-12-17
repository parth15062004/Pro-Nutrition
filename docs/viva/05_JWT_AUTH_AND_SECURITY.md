# Pro Nutrition — JWT Authentication, Cookies & Security Architecture
## 05. Dual-Token Architecture, Argon2id, CSRF Double-Submit & Session Migration

---

### 1. The Authentication Architecture Overview

Pro Nutrition employs an enterprise-grade, **dual-token hybrid authentication architecture** combining:
1. **Stateless JWT Access Tokens:** 15-minute expiration, signed with HMAC-SHA256 (`HS256`) via the modern `jose` library, transported inside a secure `HttpOnly` cookie (`pronutrition.access`).
2. **Rotating Opaque Refresh Tokens:** 7-day expiration, 80-character cryptographically random hex strings, stored strictly as **SHA-256 hashes** in MongoDB (`refresh_tokens` collection) with token-family reuse detection, transported inside an `HttpOnly` cookie scoped to `/api/v1/auth` (`pronutrition.refresh`).
3. **Double-Submit Signed CSRF Protection:** Cryptographically signed HMAC-SHA256 tokens transported via client-readable cookie (`XSRF-TOKEN`) and synchronized via the `x-csrf-token` HTTP request header.
4. **Stateful Administrative Revocation:** A hybrid revocation mechanism providing instant single-device logout (via JTI blacklisting in `revoked_tokens`) and global multi-device logout (via user `tokenVersion` bumping).

```mermaid
sequenceDiagram
    autonumber
    participant React as React 19 Client
    participant AuthMW as requireAuth Middleware
    participant TokenSvc as tokenService (jose)
    participant AuthCtrl as authController
    participant DB as MongoDB (pronutrition)

    Note over React,DB: 1. Customer Login Flow
    React->>AuthCtrl: POST /api/v1/auth/login { email, password }
    AuthCtrl->>DB: User.findOne({ email })
    DB-->>AuthCtrl: User record with Argon2id passwordHash
    AuthCtrl->>AuthCtrl: argon2.verify(passwordHash, password)
    AuthCtrl->>TokenSvc: generateAccessToken(user) [15m JWT]
    AuthCtrl->>TokenSvc: generateRefreshToken() [80-char hex]
    AuthCtrl->>DB: RefreshToken.create({ user, tokenHash: sha256(raw), tokenFamily })
    AuthCtrl-->>React: Set-Cookie: pronutrition.access (HttpOnly, 15m)<br/>Set-Cookie: pronutrition.refresh (HttpOnly, 7d, /api/v1/auth)<br/>Set-Cookie: XSRF-TOKEN (Readable, 7d)<br/>Body: { success: true, user }

    Note over React,DB: 2. Protected Request Flow
    React->>AuthMW: GET /api/v1/orders/me [Cookie: pronutrition.access]
    AuthMW->>TokenSvc: verifyAccessToken(token) [Validates signature & exp]
    AuthMW->>DB: RevokedToken.exists({ jti }) [Single-device check]
    AuthMW->>DB: User.findById(sub) [tokenVersion check]
    AuthMW-->>AuthCtrl: req.user attached -> Controller proceeds
    AuthCtrl-->>React: 200 OK with orders data

    Note over React,DB: 3. Token Rotation (Refresh) Flow
    React->>AuthCtrl: POST /api/v1/auth/refresh [Cookie: pronutrition.refresh, Header: x-csrf-token]
    AuthCtrl->>DB: RefreshToken.findOne({ tokenHash: sha256(raw) })
    AuthCtrl->>DB: RefreshToken.findOneAndUpdate({ revoked: false }, { $set: { revoked: true, reason: 'rotated' } })
    AuthCtrl->>TokenSvc: Issue fresh Access Token + fresh Refresh Token in same family
    AuthCtrl->>DB: RefreshToken.create({ newHash, sameFamily })
    AuthCtrl-->>React: Set-Cookie updated tokens (Rotated!)
```

---

### 2. Detailed Step-by-Step Flow Traces

#### Flow 1: Customer Registration & Password Hashing
- **Frontend Action:** User fills registration form in `AuthModal.jsx` and clicks "Create Account".
- **API Request:** `POST /api/v1/auth/register` with `{ name, email, password, mobile, address }`.
- **Validation:** `validateRegister` middleware validates email syntax, password length (>= 6), and name.
- **Hashing with Argon2id (`backend/controllers/authController.js`, lines 58–60):**
  ```javascript
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id
  });
  ```
  *Why Argon2id?* Argon2id is the winner of the Password Hashing Competition (PHC). It provides superior resistance against both GPU-based brute-force attacks and side-channel timing attacks by combining memory-hard computation with data-independent memory access.
- **Persistence:** Creates `User` document with `tokenVersion: 0`.
- **Token Generation:** Generates access token, opaque refresh token, and user-bound CSRF token (`u_${user._id}`).
- **Cookies Issued:** Sets `pronutrition.access`, `pronutrition.refresh`, and `XSRF-TOKEN`.

---

#### Flow 2: Customer Login
- **Frontend Action:** User submits email & password in `AuthModal.jsx`.
- **API Request:** `POST /api/v1/auth/login`. Throttled by `authLimiter` (max 30 requests / 15 min).
- **Controller Logic (`authController.js`, lines 107–159):**
  1. Finds user by normalized lowercase email.
  2. Verifies password: `const isMatch = await argon2.verify(user.passwordHash, password);`.
  3. Generates fresh access token with standard JWT claims.
  4. Generates a fresh random refresh token, hashes it with SHA-256, assigns a new `tokenFamily` UUID, and persists it in `RefreshToken` collection.
  5. Sets cookies and returns `user.toSafeObject()`.

---

#### Flow 3: Protected Request Authentication (`requireAuth`)
- **Middleware:** `backend/middleware/auth.js`.
- **Step-by-Step Checks:**
  1. Reads `req.cookies["pronutrition.access"]` (or fallback `Authorization: Bearer <token>`). If missing -> returns `401 AUTHENTICATION_REQUIRED`.
  2. Cryptographically verifies token via `tokenService.verifyAccessToken(token)`:
     - Validates HMAC signature using `JWT_ACCESS_SECRET`.
     - Validates `iss: "pronutrition-api"` and `aud: "pronutrition-client"`.
     - Validates expiration (`exp`). If expired -> returns `401 TOKEN_EXPIRED`.
  3. Checks single-device blacklist: `RevokedToken.exists({ jti: payload.jti })`. If found -> returns `401 TOKEN_REVOKED`.
  4. Queries database for user: `User.findById(payload.sub).select("-passwordHash")`.
  5. Enforces global multi-device logout: `if (user.tokenVersion !== payload.tv) return 401 TOKEN_REVOKED;`.
  6. Injects `req.user = user` and `req.userId = user._id`, calling `next()`.

---

#### Flow 4: Refresh Token Rotation & 15-Second Grace Window
- **Route:** `POST /api/v1/auth/refresh`. Requires CSRF verification.
- **Controller Logic (`authController.js`, lines 161–331):**
  1. Reads raw refresh token from `req.cookies["pronutrition.refresh"]`.
  2. Hashes token using SHA-256: `hashToken(rawToken)`.
  3. Searches `RefreshToken` collection: `findOne({ tokenHash })`.
  4. **Reuse Detection & Token-Family Invalidation:**
     - If the token is already marked `revoked: true`:
       - If it was rotated within the last 15 seconds (`isWithinGraceWindow`) and matches the client's IP and User-Agent (`isSameClient`), it is a legitimate concurrent request. The server conservatively rejects the second request with `TOKEN_ALREADY_ROTATED` without destroying the active family.
       - If it is replayed **outside the 15-second window** OR by a **different client (different IP/User-Agent)**: The system detects a **Token Theft Attack**! It immediately triggers `triggerFamilyRevocation()`:
         ```javascript
         // Revoke entire token family:
         await RefreshToken.updateMany({ tokenFamily: tokenDoc.tokenFamily }, { $set: { revoked: true, revocationReason: "reuse_detected" } });
         // Invalidate all active access tokens by bumping tokenVersion:
         await User.findByIdAndUpdate(tokenDoc.user, { $inc: { tokenVersion: 1 } });
         ```
  5. **Atomic Claim & Rotation:**
     - Atomically marks current token revoked using `RefreshToken.findOneAndUpdate({ _id: tokenDoc._id, revoked: false }, { $set: { revoked: true, revocationReason: "rotated" } })`.
     - Generates and persists replacement refresh token under the same `tokenFamily`.
     - Issues fresh 15-minute access token and fresh cookies.

---

#### Flow 5: Single-Device Logout vs Logout-All
- **Single-Device Logout (`POST /api/v1/auth/logout`):**
  1. Reads calling access token's JTI.
  2. Persists JTI into `RevokedToken` collection with a TTL index matching token expiration.
  3. Marks the current refresh token as `revoked: true` in `RefreshToken`.
  4. Clears cookies from client browser (`clearAuthCookies(res)`).
  5. Leaves sessions on other devices completely intact!
- **Logout from All Devices (`POST /api/v1/auth/logout-all`):**
  1. Revokes calling access token's JTI.
  2. Marks **ALL** refresh tokens for this user as revoked: `RefreshToken.updateMany({ user: userId, revoked: false }, { $set: { revoked: true, revocationReason: "logout_all" } })`.
  3. Increments user's `tokenVersion` by 1: `User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } })`.
  4. Now, every single access token issued prior to this moment has `payload.tv < user.tokenVersion`, causing `requireAuth` to reject them instantly on every device!

---

#### Flow 6: Password Recovery via 6-Digit OTP
1. **Forgot Request (`POST /api/v1/auth/forgot-password`):**
   - User enters email.
   - Enforces 60-second cooldown between requests.
   - Generates cryptographically secure 6-digit integer (`crypto.randomInt(100000, 1000000)`).
   - Hashes OTP with Argon2id and stores in `PasswordResetOtp` with 10-minute TTL.
   - Dispatches email via `nodemailer` (or development console logger).
2. **OTP Verification (`POST /api/v1/auth/verify-otp`):**
   - Verifies code using `argon2.verify(otpRecord.otpHash, otp)`.
   - Enforces max 5 verification attempts.
   - Upon success, issues short-lived (15-min) signed JWT authorization token inside `pronutrition.reset_auth` cookie.
3. **Password Reset (`POST /api/v1/auth/reset-password`):**
   - Requires verified `pronutrition.reset_auth` cookie.
   - Hashes new password with Argon2id and updates `user.passwordHash`.
   - Bumps `user.tokenVersion` and revokes all active refresh tokens to terminate sessions on old password.

---

### 3. JWT Anatomy & Cryptographic Claims

A JSON Web Token consists of three Base64URL-encoded parts separated by periods (`.`):
$$\text{JWT} = \text{Header} \,.\, \text{Payload} \,.\, \text{Signature}$$

#### Real Decoded Pro Nutrition Access Token:

##### 1. Header:
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```
*Algorithm:* HMAC using SHA-256 hash algorithm with a symmetric secret key (`JWT_ACCESS_SECRET`).

##### 2. Payload:
```json
{
  "sub": "673752e89123456789abcdef",
  "role": "customer",
  "tv": 0,
  "iss": "pronutrition-api",
  "aud": "pronutrition-client",
  "iat": 1731916800,
  "exp": 1731917700,
  "jti": "b48c12a0-4c3e-4d89-9a1b-7123456789ab"
}
```

##### Explanation of Claims:
- `sub` (Subject): MongoDB `_id` of the user.
- `role`: Authorization role (`"customer"` or `"admin"`).
- `tv` (Token Version): Matches `user.tokenVersion` in database for global revocation.
- `iss` (Issuer): `"pronutrition-api"`.
- `aud` (Audience): `"pronutrition-client"`.
- `iat` (Issued At): Unix epoch timestamp of creation.
- `exp` (Expiration): Unix epoch timestamp (exactly 15 minutes after `iat`).
- `jti` (JWT ID): Unique UUID v4 identifying this specific token instance for JTI blacklisting.

##### 3. Signature:
$$\text{HMACSHA256}(\text{base64UrlEncode}(\text{header}) + "." + \text{base64UrlEncode}(\text{payload}), \text{secret})$$

*Crucial Security Rule:* **Never store passwords, credit card details, or sensitive personal data in a JWT payload!** The payload is merely Base64URL-encoded, meaning anyone who can view the token can read the payload in plain text.

---

### 4. Cookie Security Flags Explained

All authentication credentials in Pro Nutrition are transmitted in HTTP response cookies using strict security flags (`backend/config/jwtConfig.js`):

| Cookie Flag | Setting in Pro Nutrition | What It Does & Why It Matters |
| :--- | :--- | :--- |
| `httpOnly` | `true` (for access, refresh, reset) | Prevents client-side JavaScript (`document.cookie`) from accessing the cookie. **Immune to Cross-Site Scripting (XSS) token theft!** |
| `httpOnly` | `false` (for `XSRF-TOKEN`) | Explicitly readable so React frontend can read the token string and put it into the `x-csrf-token` header. |
| `secure` | `isProduction()` (`false` in dev, `true` in prod) | Ensures the cookie is only transmitted over encrypted HTTPS connections in production. |
| `sameSite` | `"lax"` | Provides baseline protection against Cross-Site Request Forgery by withholding cookies on cross-site subrequests while permitting top-level navigations. |
| `path` | `"/"` (for access & CSRF) | Transmitted across all application endpoints. |
| `path` | `"/api/v1/auth"` (for refresh & reset) | Scopes the refresh token cookie strictly to auth routes, preventing transmission during catalog or product browsing! |
| `maxAge` | 15 min (access), 7 days (refresh, CSRF) | Browser automatically discards the cookie when `maxAge` expires. |

---

### 5. CSRF Double-Submit Signed Cookie Protection

Cross-Site Request Forgery (CSRF) occurs when a malicious website tricks a user's browser into executing an unauthorized action on a site where the user is currently authenticated. Because browsers automatically attach cookies (`pronutrition.access`) to cross-origin requests, cookie-based authentication requires CSRF defense.

#### How Pro Nutrition's Custom CSRF Mechanism Works (`backend/middleware/csrf.js`):

1. **Token Generation:**
   Token structure: `rawToken.binding.timestamp.signature`
   - `rawToken`: 32 cryptographically random bytes (hex).
   - `binding`: `"guest"` or `"u_<userId>"`.
   - `timestamp`: Date in milliseconds (valid for 7 days).
   - `signature`: HMAC-SHA256 of `raw.binding.timestamp` using `CSRF_SECRET`.

2. **Double-Submit Verification:**
   On state-changing operations (POST, PUT, PATCH, DELETE), `verifyCsrf` requires:
   - The token in the `XSRF-TOKEN` cookie.
   - The identical token in the `x-csrf-token` HTTP header.
   - The browser's Same-Origin Policy prevents an attacker site on `evil.com` from reading `XSRF-TOKEN`, so the attacker cannot generate the required matching header!
   - Compares cookie token and header token using `crypto.timingSafeEqual()` to prevent timing attacks.
   - Validates that the binding matches the authenticated user (`u_${req.user._id}`).

---

### 6. The Historical Session Migration: Why & How

Earlier iterations of Pro Nutrition used server-side Express sessions (`express-session` + `connect-mongo`).

#### Comparison: Traditional Sessions vs Modern JWT Migration

| Feature | Legacy Implementation | Current Implementation |
| :--- | :--- | :--- |
| **Session Identification** | Session ID cookie (`connect.sid`) | Signed JWT (`pronutrition.access`) + Refresh Token (`pronutrition.refresh`) |
| **Server Storage** | Full session object stored in MongoDB `sessions` collection for every request | Stateless access token verification; MongoDB used only for refresh tokens and revocations |
| **Database Overhead** | **1 read + 1 write on every single HTTP request** (session lookup & touch) | **0 database queries** for access token verification (pure cryptographic verification) |
| **Third-Party Services** | Coupled to Express and MongoDB | Standard JWT format ready for multi-service microservices |
| **Revocation Strategy** | `req.session.destroy()` | Single-device JTI blacklist + Multi-device `tokenVersion` bump |
| **Dependencies Used** | `express-session`, `connect-mongo` | `jose` (standard cryptographic JWT), `argon2` |

*Examiner Question:* *"Why did you not keep session IDs if you still store refresh tokens in MongoDB?"*
*Winning Answer:* *"Access tokens handle 99% of all API requests (fetching products, viewing profile, adding to cart, submitting orders) with zero database overhead, because their validity is cryptographically self-contained. MongoDB is only queried once every 15 minutes when refreshing the token, or during explicit logouts. This provides the performance advantages of stateless JWTs while preserving the security guarantees of stateful server-side revocation."*

Turn to [06_COMPLETE_API_REFERENCE.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/06_COMPLETE_API_REFERENCE.md) for the complete 42-endpoint REST API reference table.
