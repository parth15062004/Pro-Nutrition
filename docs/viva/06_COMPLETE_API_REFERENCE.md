# Pro Nutrition — Complete REST API Reference
## 06. Endpoint Matrix, Request/Response Payloads & HTTP Specifications

---

### 1. REST Architecture & HTTP Protocols Fundamentals

#### What is an API?
An **Application Programming Interface (API)** is a formalized set of rules, protocols, and data contracts that allows different software applications to communicate and exchange data programmatically.

#### What is a REST API?
A **Representational State Transfer (REST)** API is an architectural style for distributed systems characterized by:
1. **Client-Server Separation:** The client (React 19 SPA) manages UI and user state; the server (Node/Express 5) manages business logic and database persistence.
2. **Stateless Operations:** Each individual HTTP request contains all necessary credentials and parameters to execute.
3. **Resource-Oriented URIs:** Entities are named as nouns in lowercase plural form (e.g. `/api/v1/products`, `/api/v1/orders`), with specific instances identified via URL parameters (e.g. `/:orderNumber`).
4. **Standard HTTP Methods:** Method semantics dictate the intended action.
5. **Uniform Representations:** Data is exchanged using standard `application/json` serialization.

---

#### HTTP Methods Semantic Matrix

| Method | Intended Semantic | Safe? | Idempotent? | Pro Nutrition Project Example |
| :--- | :--- | :---: | :---: | :--- |
| **GET** | Retrieve resource without modifying server state | **YES** | **YES** | `GET /api/v1/products` (Catalog list) |
| **POST** | Create a new subordinate resource or execute action | **NO** | **NO** | `POST /api/v1/orders` (Create order) |
| **PUT** | Replace a resource entirely | **NO** | **YES** | Not used (Pro Nutrition prefers fine-grained `PATCH`) |
| **PATCH** | Apply partial update to an existing resource | **NO** | **NO / YES** | `PATCH /api/v1/user/profile` (Update name/phone) |
| **DELETE** | Remove an existing resource | **NO** | **YES** | `DELETE /api/v1/cart/items` (Remove SKU from cart) |

*Idempotency Defined:* An HTTP method is idempotent if executing the exact same request multiple times produces the identical server-side state as executing it once. `GET`, `PUT`, and `DELETE` are inherently idempotent. `POST` is non-idempotent by default, which is why Pro Nutrition implements the `OrderIdempotency` model to make `POST /api/v1/orders` safely idempotent!

---

#### HTTP Status Codes Used in Pro Nutrition

| Status Code | Meaning | When Returned in Pro Nutrition |
| :--- | :--- | :--- |
| **200 OK** | Standard success for read or mutation | Successful login, profile retrieval, cart fetch, order retrieval |
| **201 Created** | New resource created on server | User registered (`POST /register`), Order placed (`POST /orders`) |
| **400 Bad Request** | Syntactic or semantic validation error | Invalid email syntax, empty cart on checkout, missing fields |
| **401 Unauthorized** | Missing or invalid authentication | Missing JWT cookie, expired token, revoked session |
| **403 Forbidden** | Authenticated, but lacking permission or CSRF | CSRF signature mismatch, viewing someone else's order, missing OTP token |
| **404 Not Found** | Target resource does not exist | Invalid product slug, unknown orderNumber, unmatched route |
| **409 Conflict** | Concurrency conflict or duplicate record | Email already registered (`code 11000`), concurrent checkout processing |
| **422 Unprocessable Entity** | Business rule violation or payload mismatch | Idempotency key reused with mismatched shipping address or cart payload |
| **429 Too Many Requests** | Rate limit quota exceeded | Exceeding 30 auth attempts / 15m or 5 OTP requests / hour |
| **500 Server Error** | Unexpected exception or database failure | Database disconnect, unexpected server crash |

---

### 2. Complete 42-Endpoint API Matrix

The following table documents every confirmed endpoint mounted in `backend/server.js`:

#### 2.1 Authentication & Profile Subsystem (`/api/v1/auth`)
*Route File:* `backend/routes/authRoutes.js` | *Controller:* `backend/controllers/authController.js`

| Method | Endpoint Path | Middleware Stack | Auth? | CSRF? | Request Body / Params | Success Status & Response Shape | Error Codes |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **GET** | `/api/v1/auth/csrf-token` | None | No | No | None | `200` `{ success: true, csrfToken }` | `500` |
| **POST** | `/api/v1/auth/register` | `authLimiter`, `validateRegister` | No | No | `{ name, email, password, mobile?, address? }` | `201` `{ success: true, user, csrfToken }` | `400`, `409`, `429` |
| **POST** | `/api/v1/auth/login` | `authLimiter`, `validateLogin` | No | No | `{ email, password }` | `200` `{ success: true, user, csrfToken }` | `400`, `401`, `429` |
| **POST** | `/api/v1/auth/refresh` | `authLimiter`, `verifyCsrf` | Cookie | **Yes** | Cookie: `pronutrition.refresh` | `200` `{ success: true, user, csrfToken }` | `401`, `403`, `429` |
| **GET** | `/api/v1/auth/me` | `requireAuth` | **Yes** | No | None (reads cookie) | `200` `{ success: true, user, csrfToken }` | `401` |
| **PATCH**| `/api/v1/auth/profile` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | `{ name?, mobile?, address? }` | `200` `{ success: true, user }` | `400`, `401`, `403`, `404` |
| **POST** | `/api/v1/auth/logout` | `verifyCsrf` | Optional| **Yes** | Cookies cleared | `200` `{ success: true, csrfToken }` | `403` |
| **POST** | `/api/v1/auth/logout-all`| `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Cookies cleared | `200` `{ success: true, csrfToken }` | `401`, `403` |
| **POST** | `/api/v1/auth/forgot-password`| `forgotPasswordLimiter`, `validateForgotPassword` | No | No | `{ email }` | `200` `{ success: true, message }` | `400`, `429` |
| **POST** | `/api/v1/auth/verify-otp` | `verifyOtpLimiter`, `validateVerifyOtp`, `verifyCsrf` | No | **Yes** | `{ email, otp }` | `200` `{ success: true, resetToken }` | `400`, `403`, `429` |
| **POST** | `/api/v1/auth/reset-password`| `authLimiter`, `validateResetPassword`, `verifyCsrf` | Token | **Yes** | `{ email, newPassword }` + `pronutrition.reset_auth` | `200` `{ success: true, csrfToken }` | `400`, `403`, `404` |

---

#### 2.2 Product Catalog Subsystem (`/api/v1/products`)
*Route File:* `backend/routes/productRoutes.js` | *Controller:* `backend/controllers/productController.js`

| Method | Endpoint Path | Middleware Stack | Auth? | CSRF? | Request Parameters | Success Status & Response Shape | Error Codes |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **GET** | `/api/v1/products` | None | No | No | Query: `category`, `search`, `sort` | `200` `{ success: true, count, products: [...] }` | `500` |
| **GET** | `/api/v1/products/:slug` | None | No | No | Param: `:slug` (string) | `200` `{ success: true, product: {...} }` | `404`, `500` |

---

#### 2.3 Product Reviews Subsystem (`/api/v1/products/:slug/reviews`)
*Route File:* `backend/routes/reviewRoutes.js` | *Controller:* `backend/controllers/reviewController.js`

| Method | Endpoint Path | Middleware Stack | Auth? | CSRF? | Request Parameters / Body | Success Status & Response Shape | Error Codes |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **GET** | `/api/v1/products/:slug/reviews` | None | No | No | Param: `:slug`, Query: `page`, `limit`, `sort` | `200` `{ success: true, reviews, stats, pagination }` | `404` |
| **GET** | `/api/v1/products/:slug/reviews/eligibility` | `requireAuth` | **Yes** | No | Param: `:slug` | `200` `{ success: true, eligible, verifiedPurchase, existingReview }` | `401`, `404` |
| **POST** | `/api/v1/products/:slug/reviews` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ rating, title?, comment }` | `201` `{ success: true, review }` | `400`, `401`, `403`, `409` |
| **PATCH**| `/api/v1/products/:slug/reviews` & `/:reviewId` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ rating?, title?, comment? }` | `200` `{ success: true, review }` | `400`, `401`, `403`, `404` |
| **DELETE**| `/api/v1/products/:slug/reviews` & `/:reviewId` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Param: `:slug` (and optional `:reviewId`) | `200` `{ success: true, message }` | `401`, `403`, `404` |

---

#### 2.4 Shopping Cart Subsystem (`/api/v1/cart`)
*Route File:* `backend/routes/cartRoutes.js` | *Controller:* `backend/controllers/cartController.js`

| Method | Endpoint Path | Middleware Stack | Auth? | CSRF? | Request Parameters / Body | Success Status & Response Shape | Error Codes |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **GET** | `/api/v1/cart` | `requireAuth` | **Yes** | No | None | `200` `{ success: true, cart: { items, subtotal, ... } }` | `401` |
| **POST** | `/api/v1/cart/items` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ product: productId, variantSku, quantity }` | `200` `{ success: true, cart }` | `400`, `401`, `403`, `404` |
| **PATCH**| `/api/v1/cart/items` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ product, variantSku, quantity }` | `200` `{ success: true, cart }` | `400`, `401`, `403` |
| **DELETE**| `/api/v1/cart/items` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ product, variantSku }` | `200` `{ success: true, cart }` | `400`, `401`, `403` |
| **DELETE**| `/api/v1/cart` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | None | `200` `{ success: true, cart: { items: [] } }` | `401`, `403` |
| **POST** | `/api/v1/cart/merge` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ items: [...], mergeId }` | `200` `{ success: true, cart }` | `400`, `401`, `403`, `409` |

---

#### 2.5 Wishlist Subsystem (`/api/v1/wishlist`)
*Route File:* `backend/routes/wishlistRoutes.js` | *Controller:* `backend/controllers/wishlistController.js`

| Method | Endpoint Path | Middleware Stack | Auth? | CSRF? | Request Parameters / Body | Success Status & Response Shape | Error Codes |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **GET** | `/api/v1/wishlist` | `requireAuth` | **Yes** | No | None | `200` `{ success: true, count, products: [...] }` | `401` |
| **POST** | `/api/v1/wishlist/items` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ productId }` | `200` `{ success: true, products: [...] }` | `400`, `401`, `403`, `404` |
| **DELETE**| `/api/v1/wishlist/items` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ productId }` | `200` `{ success: true, products: [...] }` | `400`, `401`, `403` |
| **POST** | `/api/v1/wishlist/merge` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ productIds: [...] }` | `200` `{ success: true, products: [...] }` | `400`, `401`, `403` |

---

#### 2.6 Orders & Checkout Subsystem (`/api/v1/orders`)
*Route File:* `backend/routes/orderRoutes.js` | *Controller:* `backend/controllers/orderController.js`

| Method | Endpoint Path | Middleware Stack | Auth? | CSRF? | Request Parameters / Body / Headers | Success Status & Response Shape | Error Codes |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **POST** | `/api/v1/orders` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Header: `x-idempotency-key`, Body: `{ shippingAddress: {...} }` | `201` `{ success: true, order }` (or `200` if idempotent replay) | `400`, `401`, `403`, `409`, `422` |
| **GET** | `/api/v1/orders/me` | `requireAuth` | **Yes** | No | None | `200` `{ success: true, count, orders: [...] }` | `401` |
| **GET** | `/api/v1/orders/:orderNumber` | `requireAuth` | **Yes** | No | Param: `:orderNumber` (string) | `200` `{ success: true, order }` | `401`, `403`, `404` |
| **PATCH**| `/api/v1/orders/:orderNumber/cancel`| `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Param: `:orderNumber` | `200` `{ success: true, order }` | `400`, `401`, `403`, `404` |

---

#### 2.7 Customer Profile & Saved Addresses Subsystem (`/api/v1/user`)
*Route File:* `backend/routes/userRoutes.js` | *Controller:* `backend/controllers/userController.js`

| Method | Endpoint Path | Middleware Stack | Auth? | CSRF? | Request Parameters / Body | Success Status & Response Shape | Error Codes |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **GET** | `/api/v1/user/profile` | `requireAuth` | **Yes** | No | None | `200` `{ success: true, user }` | `401`, `404` |
| **PATCH**| `/api/v1/user/profile` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ name?, mobile?, address? }` | `200` `{ success: true, user }` | `400`, `401`, `403` |
| **GET** | `/api/v1/user/addresses` | `requireAuth` | **Yes** | No | None | `200` `{ success: true, addresses: [...] }` | `401` |
| **POST** | `/api/v1/user/addresses` | `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Body: `{ name, phone, street, city, state, pincode, isDefault? }` | `201` `{ success: true, addresses: [...] }` | `400`, `401`, `403` |
| **PATCH**| `/api/v1/user/addresses/:addressId`| `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Param: `:addressId`, Body: `{ ...fields }` | `200` `{ success: true, addresses: [...] }` | `400`, `401`, `403`, `404` |
| **DELETE**| `/api/v1/user/addresses/:addressId`| `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Param: `:addressId` | `200` `{ success: true, addresses: [...] }` | `401`, `403`, `404` |
| **PATCH**| `/api/v1/user/addresses/:addressId/default`| `requireAuth`, `verifyCsrf` | **Yes** | **Yes** | Param: `:addressId` | `200` `{ success: true, addresses: [...] }` | `401`, `403`, `404` |

---

#### 2.8 Diagnostic & Server Root Endpoints (`server.js`)

| Method | Endpoint Path | Middleware Stack | Auth? | CSRF? | Purpose & Response |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **GET** | `/` | None | No | No | `200` `"ProNutrition Backend is running"` |
| **GET** | `/api/v1/test` | None | No | No | `200` `{ message: "API is working", project: "ProNutrition" }` |
| **POST** | `/api/v1/test` | None | No | No | `200` `{ received: req.body }` |

---

### 3. REST Mini-Q&A for Oral Viva

**Q1: What is the difference between path parameters, query parameters, and request body?**
- **Path Parameters (`req.params`):** Embedded within the URL path to identify a specific entity (e.g. `/orders/PRONUT-20261118-8A3F12`).
- **Query Parameters (`req.query`):** Appended to the URL following a `?` symbol to filter, paginate, or sort collections without changing identity (e.g. `/products?category=protein&sort=price_asc`).
- **Request Body (`req.body`):** Transmitted within the HTTP payload stream (usually JSON) to supply detailed data for creating or updating resources (e.g. shipping address during checkout).

**Q2: Why use `/api/v1/` instead of `/api/`?**
API versioning ensures backward compatibility. If the server team needs to introduce breaking changes in the future (e.g. changing response shapes or authentication headers), they can deploy `/api/v2/` without breaking mobile apps or frontend clients that rely on the v1 API contract.

Turn to [07_POSTMAN_API_PRACTICAL.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/07_POSTMAN_API_PRACTICAL.md) to practice manual industry API testing with Postman, cookie handling, and assertion test scripts.
