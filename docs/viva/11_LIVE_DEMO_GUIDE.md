# Pro Nutrition — Live Practical Viva Demonstration Guide
## 11. Step-by-Step 10–15 Minute Examiner Presentation Script

---

### Demonstration Overview & Time Allocation

| Section | Demonstration Module | Target Duration | Key Artifact / Tool Open |
| :---: | :--- | :---: | :--- |
| **Demo A** | **Full-Stack Architecture Overview** | 2 minutes | VS Code File Tree & `server.js` / `main.jsx` |
| **Demo B** | **React 19 Components & Context State** | 2 minutes | `ProductCard.jsx` & `CartContext.jsx` |
| **Demo C** | **Controlled Forms & Client Validation** | 2 minutes | `CheckoutModal.jsx` / `AccountModal.jsx` |
| **Demo D** | **Backend Request Pipeline & Controllers** | 2 minutes | `server.js` -> `orderRoutes.js` -> `orderController.js` |
| **Demo E** | **Industry API Testing with Postman** | 2 minutes | Postman: `GET /products`, Login, Cookie Jar, CSRF |
| **Demo F** | **Database Inspection in MongoDB Compass** | 2 minutes | MongoDB Compass: `pronutrition` collections |
| **Demo G** | **Browser E-Commerce Flow Demonstration** | 2 minutes | Chrome Browser: `http://localhost:5173` |
| **Demo H** | **Security Defense Deep-Dive** | 1 minute | `tokenService.js` & `csrf.js` |

---

### Demo A: Architecture Overview (2 Minutes)

#### Exact Files to Open:
1. Root Workspace: `d:\Projects\WT\Class_React\a-pro-nutrition`
2. `src/main.jsx`
3. `backend/server.js`

#### Presentation Script & Talking Points:
> *"Good morning, Examiner. I am presenting **Pro Nutrition**, a full-stack e-commerce web application engineered with modern standards.*
>
> *Here in the workspace, we have a clean separation of concerns:*
> - *The **`src/`** directory contains our client-side Single Page Application built on **React 19** and bundled with **Vite 8**.*
> - *The **`backend/`** directory contains our RESTful API built on **Node.js** with **Express 5** and **Mongoose 9**.*
> - *The application is backed by a local **MongoDB** database (`pronutrition`).*
>
> *Our architecture uses client-side rendering with asynchronous REST calls. Notice in `src/main.jsx` that we mount `<AuthProvider>` at the root level, which wraps the entire application. In `backend/server.js`, we configure an ordered security middleware pipeline including Helmet, CORS with credentials enabled for our Vite origin, body parsers, cookie parsers, and custom CSRF protection before mounting our API routes."*

---

### Demo B: React 19 Components & Context (2 Minutes)

#### Exact Files to Open:
1. `src/components/ProductCard.jsx` (lines 15–70)
2. `src/context/CartContext.jsx` (lines 35–80)

#### Presentation Script & Talking Points:
> *"Let's look at how our React components are structured. Every component in Pro Nutrition is a functional component utilizing modern hooks.*
>
> *In `ProductCard.jsx`, you can see clean component architecture:*
> - *It receives declarative **props**: `product`, `onQuickView`, and `onAddToCart`.*
> - *It consumes global wishlist state directly using our custom hook `useWishlist()`.*
> - *It employs **conditional rendering**: for example, rendering a 'BESTSELLER' badge only when `product.bestseller` is true.*
> - *Notice how the wishlist heart button binds to a synthetic `onClick` event that calls `e.stopPropagation()` so that clicking the heart doesn't inadvertently trigger the quick view modal.*
>
> *Now, if we look at `CartContext.jsx`, we see how we avoid prop drilling. The `CartProvider` maintains cart state. If the user is a guest, items persist to `localStorage`. If the user is authenticated, it calls our backend `cartService`. Any component in the app—from the Navbar badge to the ProductCard button—can simply call `const { handleAddToCart } = useCart()` to mutate cart state."*

---

### Demo C: Controlled Forms & Client Validation (2 Minutes)

#### Exact Files to Open:
1. `src/components/CheckoutModal.jsx` (lines 530–575 & lines 230–265)

#### Presentation Script & Talking Points:
> *"Forms in Pro Nutrition are implemented strictly as **Controlled Components**, meaning React state is the single source of truth.*
>
> *In `CheckoutModal.jsx` around line 530:*
> - *Notice our address inputs: `<input value={shippingAddress.name} onChange={(e) => handleInputChange('name', e.target.value)} />`.*
> - *Whenever the user types, `handleInputChange` updates state and clears any existing validation error on that field.*
> - *If an error exists, we conditionally append the CSS class `input-error` to render a clean red border.*
> - *Notice that the input has `disabled={isSubmitting}`, preventing users from altering values while the network request is in flight.*
>
> *On submission in `handleSubmitOrder` (line 270), we call `e.preventDefault()` to stop the default browser page reload, execute our client-side `validateForm()` checks, extract our stable `idempotencyKeyRef.current` UUID, and asynchronously submit the order via `orderService.createOrder()`."*

---

### Demo D: Backend Request Pipeline & Controllers (2 Minutes)

#### Exact Files to Open:
1. `backend/routes/orderRoutes.js` (lines 16–25)
2. `backend/controllers/orderController.js` (lines 390–425)

#### Presentation Script & Talking Points:
> *"Now let's trace that order request on the backend.*
>
> *In `orderRoutes.js` line 16, you see:*
> `router.post("/", verifyCsrf, createCodOrder);`
> *All order routes use `router.use(requireAuth)`. So when the request arrives, it first passes through `requireAuth`, which verifies the HttpOnly signed JWT access token in the cookies and attaches `req.user`. Then `verifyCsrf` validates the double-submit HMAC token.*
>
> *Next, in `orderController.js` line 397, we handle the order creation. Here is our atomic inventory reservation query:*
> *We execute `Product.findOneAndUpdate` with `$elemMatch`. This guarantees that the SKU and required stock condition match the **exact same variant element** in the array. It atomically decrements the aggregate product stock and the specific variant stock in a single database operation.*
>
> *If any item fails, our code executes a compensating rollback loop to restore any previously deducted items, deletes the idempotency lock, and returns a clean error. If successful, it creates the `Order` record, marks the idempotency lease completed, and empties the customer's cart."*

---

### Demo E: Industry API Testing with Postman (2 Minutes)

#### Exact Tool to Open:
- Postman Desktop Client (with `ProNutrition Local` environment selected)

#### Actions to Demonstrate:
1. **Show Environment:** Show `baseUrl = http://localhost:5000/api/v1`.
2. **Execute Public API:**
   - Run `GET {{baseUrl}}/products`.
   - Show status `200 OK`, response time (`< 100ms`), and the 8 products returned in the JSON body.
   - Click the **Test Results** tab to show green passing checkmarks (`Status code is 200`, `Products array >= 8`).
3. **Execute Login Request:**
   - Run `POST {{baseUrl}}/auth/login` with test credentials.
   - Show status `200 OK`.
   - Click **Cookies** link beneath the Send button: show the examiner `pronutrition.access` (HttpOnly), `pronutrition.refresh`, and `XSRF-TOKEN`.
4. **Execute Protected Endpoint:**
   - Run `GET {{baseUrl}}/auth/me`.
   - Show that the user profile returns successfully because Postman automatically transmitted the HttpOnly access cookie from the cookie jar.
5. **Demonstrate Security Rejection:**
   - Send `POST {{baseUrl}}/user/addresses` without the `x-csrf-token` header.
   - Show immediate `403 Forbidden` response (`CSRF_TOKEN_MISSING`). Explain: *"This proves that even if an attacker tricks the user's browser into sending cookies, the request is rejected without the matching CSRF token!"*

---

### Demo F: Database Inspection in MongoDB Compass (2 Minutes)

#### Exact Tool to Open:
- MongoDB Compass connected to `mongodb://localhost:27017` -> Database `pronutrition`

#### Actions to Demonstrate:
1. **Show Collections List:**
   - Point out the 11 collections: `users`, `products`, `orders`, `refresh_tokens`, `revoked_tokens`, etc.
2. **Inspect `products` Collection:**
   - Filter: `{ "category": "protein" }`.
   - Expand a document: Show the embedded `variants` array and the `visual` styling configuration.
3. **Inspect `orders` Collection:**
   - Open a recent order document.
   - Show the examiner: *"Notice that in `order.items`, we do not just store an ID. We embed snapshot objects containing `price`, `variantSku`, `flavor`, and `lineTotal`. If the store manager changes catalog prices next year, historical order invoices remain 100% accurate."*
   - Point out the `idempotencyKey` and `orderNumber`.
4. **Inspect `refresh_tokens` Collection:**
   - Show that `tokenHash` stores a 64-character SHA-256 digest: *"Plaintext refresh tokens are never persisted to disk."*
   - Point out the TTL index on `expiresAt`.

---

### Demo G: Browser E-Commerce Flow Demonstration (2 Minutes)

#### Exact Tool to Open:
- Google Chrome at `http://localhost:5173` (with DevTools Network Tab open)

#### Actions to Demonstrate:
1. **Browse & Filter:**
   - Click the "CREATINE" category card. Show that the catalog filters instantly.
   - Click the Theme Toggle button in the Navbar. Show the instant transition between Ivory Light mode and Cinematic Dark mode.
2. **Product Details:**
   - Click on "PRO WHEY PROTEIN". The `ProductModal` opens.
   - Select different flavors (Chocolate, Vanilla) — show the visual tub and price dynamic updates.
3. **Cart & Wishlist:**
   - Click "Add to Cart". The `CartDrawer` slides out.
   - Increment quantity with the `+` button. Show subtotal recalculation.
4. **Checkout (Using Existing Test User):**
   - Click "PROCEED TO CHECKOUT".
   - The `CheckoutModal` opens. Show pre-filled saved address.
   - Click "CONFIRM ORDER (CASH ON DELIVERY)".
   - Order receipt screen appears with a human-readable order number (e.g. `PRONUT-20261118-8A3F12`).
5. **Order History & Cancellation:**
   - Click the User avatar in Navbar -> "My Orders".
   - The newly placed order appears at the top in green `PLACED` status.
   - Click "Cancel Order". Status badge changes to red `CANCELLED`, and inventory is restored in the database!

---

### Demo H: Security Defense Summary (1 Minute)

#### Presentation Script & Talking Points:
> *"To conclude, Pro Nutrition implements enterprise-grade security across every layer:*
> 1. *Passwords are hashed using **Argon2id**, the PHC winner.*
> 2. *Authentication uses **Dual-Token JWTs**: 15-minute access tokens and 7-day rotating refresh tokens stored as SHA-256 hashes.*
> 3. *Tokens are transported in **HttpOnly, SameSite=Lax cookies**, providing complete immunity against XSS script theft.*
> 4. *All state-changing endpoints are defended by **HMAC-SHA256 double-submit CSRF cookies**.*
> 5. *Inventory and orders are protected against concurrency race conditions via **`$elemMatch`** and **Idempotency keys**.*
>
> *Thank you. I am ready for any technical questions you may have."*

Turn to [12_PRACTICAL_EXERCISES.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/12_PRACTICAL_EXERCISES.md) for 20 hands-on student drill exercises.
