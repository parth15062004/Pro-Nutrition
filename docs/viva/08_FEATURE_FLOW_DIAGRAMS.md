# Pro Nutrition — End-to-End Feature Flow Traces
## 08. Step-by-Step Tracing of 27 Core E-Commerce Feature Journeys

---

### The Universal Architecture Trace Pattern

Every request journey in Pro Nutrition follows a disciplined, layered flow:

$$\text{User Action} \longrightarrow \text{React Component} \longrightarrow \text{State / Context} \longrightarrow \text{Frontend Service} \longrightarrow \text{Express Route} \longrightarrow \text{Middleware} \longrightarrow \text{Controller} \longrightarrow \text{Mongoose Model} \longrightarrow \text{MongoDB} \longrightarrow \text{HTTP Response} \longrightarrow \text{UI Update}$$

---

### Trace 1: Homepage Product Catalog Loading

```mermaid
sequenceDiagram
    autonumber
    participant Browser as Browser Client
    participant App as App.jsx
    participant Service as productService.js
    participant Route as productRoutes.js
    participant Controller as productController.js
    participant Model as Product.js (Mongoose)
    participant DB as MongoDB (products)

    Browser->>App: User navigates to http://localhost:5173
    App->>App: useEffect() triggers loadProducts()
    App->>Service: fetchProducts()
    Service->>Route: GET /api/v1/products
    Route->>Controller: getProducts(req, res, next)
    Controller->>Model: Product.find({ isActive: true }).lean()
    Model->>DB: Query { isActive: true }
    DB-->>Model: Returns 8 active catalog products
    Model-->>Controller: Product document array
    Controller-->>Service: 200 OK { success: true, count: 8, products: [...] }
    Service-->>App: Resolves data
    App->>App: setProducts(data), setLoading(false)
    App->>Browser: Renders ProductCatalog grid with 8 ProductCard elements
```
- **Files Involved:** `src/App.jsx` (lines 62–78), `src/services/productService.js` (lines 14–26), `backend/routes/productRoutes.js` (line 11), `backend/controllers/productController.js` (lines 15–50), `backend/models/Product.js`.

---

### Trace 2: Live Predictive Product Search

1. **User Action:** User clicks search icon in Navbar or types in `SearchModal.jsx`.
2. **Component:** `SearchModal.jsx` receives `onChange={(e) => setSearchTerm(e.target.value)}`.
3. **State:** Local `searchTerm` state updates immediately.
4. **Execution:** In-memory filtering executes synchronously:
   ```javascript
   const searchResults = products.filter(p => 
     p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
     p.flavor.toLowerCase().includes(searchTerm.toLowerCase())
   );
   ```
5. **UI Update:** Live results list renders instant preview cards with thumbnails and prices. Zero server roundtrips required for instant 60 FPS responsiveness!

---

### Trace 3: Category Filtering

1. **User Action:** User clicks "PROTEIN" pill button in `CategorySection.jsx` or `ProductCatalog.jsx`.
2. **Component:** `CategorySection.jsx` invokes `onSelectCategory('protein')`.
3. **State:** `selectedCategory` in `src/App.jsx` changes from `'all'` to `'protein'`.
4. **Context / Memo:** `useMemo` in `App.jsx` recalculates `filteredProducts`:
   `products.filter(p => p.category === selectedCategory)`.
5. **UI Update:** Catalog grid smoothly transitions, rendering only the 3 Whey & Plant protein products.

---

### Trace 4: Product Variant Selection

1. **User Action:** User opens quick view modal for Whey Protein and clicks "Vanilla" variant badge.
2. **Component:** `ProductModal.jsx`.
3. **State:** `selectedVariantSku` state updates to `"WHEY-VAN-1KG"`.
4. **Calculation:** Component derives variant-specific pricing and stock:
   ```javascript
   const activeVariant = product.variants.find(v => v.sku === selectedVariantSku);
   const currentPrice = activeVariant?.price ?? product.price;
   const currentStock = activeVariant?.stock ?? product.stock;
   ```
5. **UI Update:** Price tag dynamically transitions from ₹2,699 to ₹2,599, stock badge reflects Vanilla inventory, and visual bottle updates flavor color accents.

---

### Trace 5: Adding an Item to Shopping Cart

1. **User Action:** User clicks "ADD TO CART" button in `ProductCard.jsx` or `ProductModal.jsx`.
2. **Component:** Calls `handleAddToCart(product, selectedVariantSku, quantity)`.
3. **Context:** `CartContext.jsx` (`handleAddToCart`).
4. **Branching:**
   - **If Guest:** Appends/increments item in local `cartItems` state and persists to `localStorage.getItem('apro_cart')`.
   - **If Authenticated:** Calls `cartService.addToCart(productId, variantSku, quantity)` -> `POST /api/v1/cart/items` with header `x-csrf-token`.
5. **Backend Processing:** `requireAuth` verifies JWT cookie -> `verifyCsrf` validates double-submit signature -> `cartController.addToCart` updates user's `Cart` document.
6. **UI Update:** `isCartOpen` set to `true`, sliding out `CartDrawer.jsx`; Navbar counter increments; floating `Toast.jsx` displays `"Added to cart"`.

---

### Trace 6: Updating Cart Item Quantity

1. **User Action:** Customer clicks `+` or `-` button in `CartDrawer.jsx`.
2. **Context:** `CartContext.jsx` invokes `handleUpdateQuantity(variantSku, newQuantity)`.
3. **State / Storage:** If guest, updates `localStorage`. If authenticated, calls `cartService.updateCartItemQuantity()` -> `PATCH /api/v1/cart/items`.
4. **Backend:** `cartController.updateCartItemQuantity` sets `items.$.quantity = newQuantity` in MongoDB.
5. **UI Update:** Subtotal, shipping fee tier calculation (free above ₹1,999), and total recalculate dynamically.

---

### Trace 7: Removing an Item from Cart

1. **User Action:** Customer clicks trash icon next to an item in `CartDrawer.jsx`.
2. **Context:** `CartContext.jsx` invokes `handleRemoveItem(variantSku)`.
3. **Backend:** `DELETE /api/v1/cart/items` with `{ product, variantSku }`.
4. **Database Query:** `Cart.updateOne({ user }, { $pull: { items: { variantSku } } })`.
5. **UI Update:** Item slides out of drawer; cart subtotal decrements.

---

### Trace 8: Adding/Removing Item from Wishlist

1. **User Action:** Customer clicks heart icon on `ProductCard.jsx`.
2. **Context:** `WishlistContext.jsx` invokes `toggleWishlist(product)`.
3. **State:** Toggles presence of `product._id` in `wishlistIds` Set.
4. **Backend:** Calls `wishlistService.addToWishlist(productId)` (`POST /api/v1/wishlist/items`) or `removeFromWishlist()` (`DELETE /api/v1/wishlist/items`).
5. **UI Update:** Heart icon turns solid accent green; Navbar wishlist badge counter updates; toast notifies user.

---

### Trace 9: Guest Cart Persistence

1. **User Action:** Non-logged-in visitor adds products to cart.
2. **Context:** `CartContext.jsx`.
3. **Storage:** `useEffect` in `CartContext.jsx` listens to `cartItems` changes:
   ```javascript
   localStorage.setItem('apro_cart', JSON.stringify(cartItems));
   ```
4. **Recovery:** When user closes the browser tab and returns days later, `CartContext` initializes state from `localStorage.getItem('apro_cart')`.

---

### Trace 10: Guest-to-Authenticated Cart Merging

```mermaid
sequenceDiagram
    autonumber
    participant React as CartContext.jsx
    participant Service as cartService.js
    participant Route as cartRoutes.js
    participant Ctrl as cartController.js
    participant MergeModel as CartMerge.js
    participant CartModel as Cart.js

    Note over React,CartModel: User was guest with items in localStorage, now logs in
    React->>Service: mergeCart(localItems, mergeId: UUID)
    Service->>Route: POST /api/v1/cart/merge [x-csrf-token, pronutrition.access]
    Route->>Ctrl: mergeCart(req, res, next)
    Ctrl->>MergeModel: CartMerge.create({ user, mergeId, status: "in_progress" })
    Note over Ctrl,MergeModel: Serializes concurrent merges via partial unique index
    Ctrl->>CartModel: Find user cart and combine quantities with localItems
    Ctrl->>CartModel: cart.save()
    Ctrl->>MergeModel: updateOne({ mergeId }, { $set: { status: "completed" } })
    Ctrl-->>Service: 200 OK { success: true, cart: [...] }
    Service-->>React: Merged cart returned
    React->>React: Clear localStorage('apro_cart'), set server cartItems
```
- **Files Involved:** `src/context/CartContext.jsx` (lines 140–185), `backend/controllers/cartController.js` (lines 550–695), `backend/models/CartMerge.js`.

---

### Trace 11: Customer Registration

1. **Action:** User submits registration form in `AuthModal.jsx`.
2. **Context:** `AuthContext.jsx` calls `register(payload)`.
3. **API:** `POST /api/v1/auth/register`.
4. **Backend:** Validates body -> Hashes password with Argon2id -> Creates `User` -> Generates JWT access token and refresh token -> Issues HttpOnly cookies.
5. **UI:** `AuthContext` updates `user` state, `isAuthenticated` becomes `true`, modal closes, success toast appears.

---

### Trace 12: Customer Login & JWT Issuance

1. **Action:** User enters credentials in `AuthModal.jsx` and clicks "Sign In".
2. **API:** `POST /api/v1/auth/login`.
3. **Backend:** `authController.login` verifies Argon2id hash -> Generates access token (15m) -> Generates 80-char hex refresh token -> Saves SHA-256 hash in `refresh_tokens` -> Sets `pronutrition.access`, `pronutrition.refresh`, and `XSRF-TOKEN` cookies.
4. **UI:** User initials avatar appears in Navbar; guest cart merges automatically.

---

### Trace 13: Refreshing an Expired Access Token (Silent Refresh)

1. **Trigger:** Access token expires after 15 minutes. A protected request receives `401 Unauthorized` with `{ code: "TOKEN_EXPIRED" }`.
2. **Service Interceptor:** `src/services/authService.js` catches 401:
   ```javascript
   const refreshRes = await fetch('/api/v1/auth/refresh', {
     method: 'POST',
     headers: { 'x-csrf-token': getCsrfTokenFromCookie() },
     credentials: 'include'
   });
   ```
3. **Backend:** `authController.refreshToken` verifies SHA-256 hash in `RefreshToken` -> Rotates refresh token -> Issues fresh access token.
4. **Client Recovery:** Interceptor replays the original failed request with the new credentials. The customer never notices an interruption!

---

### Trace 14: Single-Device Logout

1. **Action:** Customer clicks "Log Out" in `AccountModal.jsx` or Navbar.
2. **API:** `POST /api/v1/auth/logout`.
3. **Backend:**
   - Extracts access token JTI -> Adds to `RevokedToken` collection.
   - Marks current refresh token `revoked: true` in `RefreshToken`.
   - Clears cookies via `res.clearCookie()`.
4. **UI:** `AuthContext` resets `user` to `null`, `isAuthenticated` to `false`, cart resets to empty, toast displays `"Logged out successfully"`.

---

### Trace 15: Forgot-Password OTP Flow

1. **Action:** User clicks "Forgot Password" in `AuthModal.jsx`, enters email, clicks "Send Reset Code".
2. **API:** `POST /api/v1/auth/forgot-password`.
3. **Backend:** Generates secure random 6-digit OTP -> Hashes with Argon2id -> Saves to `PasswordResetOtp` with 10-minute TTL -> Sends email.
4. **UI:** View shifts to OTP verification screen with a 60-second countdown timer.

---

### Trace 16: Editing Customer Profile Details

1. **Action:** Customer edits name or phone in `AccountModal.jsx` ("Personal Details") and clicks "Save Changes".
2. **API:** `PATCH /api/v1/user/profile` with `{ name, mobile }`.
3. **Middleware:** `requireAuth` + `verifyCsrf`.
4. **Backend:** `userController.updateProfile` updates `User` document.
5. **UI:** `AccountModal` shows green confirmation banner; `refreshUser()` updates Navbar avatar.

---

### Trace 17: Adding a Saved Delivery Address

1. **Action:** Customer fills address modal in `AccountModal.jsx` ("Saved Addresses") and clicks "Save Address".
2. **API:** `POST /api/v1/user/addresses`.
3. **Backend:** `userController.addAddress` pushes new subdocument to `user.addresses` array.
4. **UI:** Address card appears in address grid with "DEFAULT" badge if marked default.

---

### Trace 18: Placing a Cash on Delivery (COD) Order

```mermaid
sequenceDiagram
    autonumber
    participant UI as CheckoutModal.jsx
    participant Service as orderService.js
    participant Route as orderRoutes.js
    participant Ctrl as orderController.js
    participant Idem as OrderIdempotency.js
    participant Product as Product.js
    participant Order as Order.js
    participant Cart as Cart.js

    UI->>Service: createOrder({ shippingAddress, idempotencyKey })
    Service->>Route: POST /api/v1/orders [x-idempotency-key, x-csrf-token]
    Route->>Ctrl: createCodOrder(req, res, next)
    Ctrl->>Idem: Create/Claim idempotency lease (status: "in_progress")
    Ctrl->>Cart: Find user cart with populated products
    Ctrl->>Product: Atomic $elemMatch stock deduction loop
    Product-->>Ctrl: Decrements variant & total stock
    Ctrl->>Order: Order.create({ orderNumber, items, shippingAddress, paymentMethod: "COD" })
    Ctrl->>Idem: Update lease to status: "completed" with orderId
    Ctrl->>Cart: Empty user cart
    Ctrl-->>Service: 201 Created { success: true, order: {...} }
    Service-->>UI: Confirmed order returned
    UI->>UI: Displays Order Receipt Screen with orderNumber
```

---

### Trace 19: Preventing Duplicate Order Creation (Idempotency)

1. **Scenario:** Customer experiences a slow network connection and rapidly clicks "Place Order" twice.
2. **First Request:** Acquires `OrderIdempotency` lease (`status: "in_progress"`).
3. **Second Request:** Arrives at `orderController.js` with the identical `x-idempotency-key`.
4. **Detection:** Controller finds existing idempotency record:
   - If first request is still executing: Bounded wait up to 1500ms. If still executing, returns `409 Conflict` ("Checkout request currently processing").
   - If first request completed: Returns cached order with `200 OK` and `"isIdempotentReplay": true`.
5. **Result:** Exactly **one order** is created; stock is decremented **only once**!

---

### Trace 20: Deducting Variant Inventory via Atomic `$elemMatch`

1. **Location:** `backend/controllers/orderController.js`, lines 397–416.
2. **Query:**
   ```javascript
   Product.findOneAndUpdate(
     {
       _id: item.product,
       isActive: true,
       stock: { $gte: item.quantity },
       variants: {
         $elemMatch: { sku: item.variantSku, stock: { $gte: item.quantity } }
       }
     },
     { $inc: { stock: -item.quantity, "variants.$.stock": -item.quantity } },
     { returnDocument: "after", new: true }
   );
   ```
3. **Execution:** Atomic check-and-decrement directly inside MongoDB engine.
4. **Safety:** If two customers buy the last chocolate whey tub concurrently, one query succeeds and returns the updated document; the second query matches 0 documents and returns `null`, triggering a clean out-of-stock notification without race conditions!

---

### Trace 21: Retrieving Order History

1. **Action:** Customer opens `AccountModal.jsx` and clicks "My Orders" tab.
2. **API:** `GET /api/v1/orders/me`.
3. **Backend:** `Order.find({ user: req.user._id }).sort({ createdAt: -1 })`.
4. **UI:** Renders chronological list of order cards with status badges (`PLACED`, `PROCESSING`, `DELIVERED`, `CANCELLED`).

---

### Trace 22: Cancelling an Order

1. **Action:** Customer clicks "Cancel Order" on an eligible order in `AccountModal.jsx`.
2. **API:** `PATCH /api/v1/orders/:orderNumber/cancel`.
3. **Backend Checks:**
   - Ownership: `order.user.toString() === req.user._id.toString()`.
   - Permitted Status: Must be `"placed"` or `"processing"`.
   - Atomic Transition: `Order.findOneAndUpdate({ _id: order._id, status: { $in: ["placed", "processing"] } }, { $set: { status: "cancelled", cancelledAt: new Date() } })`.
4. **UI Update:** Status badge immediately switches to red `CANCELLED`; cancel button is removed.

---

### Trace 23: Restoring Inventory on Order Cancellation

1. **Trigger:** `orderController.cancelOrder` executes successfully.
2. **Restoration Loop:** Iterates through `updatedOrder.items`:
   ```javascript
   await Product.updateOne(
     { _id: item.product, variants: { $elemMatch: { sku: item.variantSku } } },
     { $inc: { stock: item.quantity, "variants.$.stock": item.quantity } }
   );
   ```
3. **Result:** Variant stock and aggregate product stock are restored in the database. Other customers can now purchase those items again.

---

### Trace 24: Submitting a Verified-Purchase Review

1. **Action:** Customer opens product modal, clicks "Reviews" tab -> "Write a Review", selects 5 stars, enters comment, and clicks "Submit".
2. **API:** `POST /api/v1/products/:slug/reviews`.
3. **Eligibility Verification:** `reviewController.createReview` checks if the customer has an order containing this product in status `["placed", "processing", "shipped", "delivered"]`.
4. **Persistence:** Sets `verifiedPurchase: true` and saves `Review` document.
5. **Rating Recalculation:** Re-computes average rating and updates `Product.rating` and `Product.reviewsCount`.
6. **UI Update:** New review appears at the top of the list with a green "VERIFIED BUYER" badge.

---

### Trace 25: Updating or Deleting an Existing Review

1. **Action:** Customer clicks "Edit" or "Delete" on their existing review.
2. **API:** `PATCH` or `DELETE /api/v1/products/:slug/reviews`.
3. **Backend:** Enforces ownership -> Updates or removes document -> Recalculates product rating stats.
4. **UI:** Review list updates instantly; average star rating reflects changes.

---

### Trace 26: Calculating Product Ratings (Review Aggregation)

1. **Trigger:** Review created, updated, or deleted.
2. **Controller Logic:**
   ```javascript
   const stats = await Review.aggregate([
     { $match: { product: product._id } },
     { $group: { _id: null, avgRating: { $avg: "$rating" }, totalReviews: { $sum: 1 } } }
   ]);
   const avg = stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;
   await Product.updateOne({ _id: product._id }, { rating: avg, reviewsCount: stats[0]?.totalReviews || 0 });
   ```
3. **Result:** Catalog cards display accurate aggregate star ratings (e.g. `4.8 ★ (124)`).

---

### Trace 27: Switching Between Light & Dark Themes

```mermaid
sequenceDiagram
    autonumber
    participant User as Customer
    participant Nav as Navbar.jsx
    participant App as App.jsx
    participant DOM as document.documentElement
    participant Storage as localStorage

    User->>Nav: Clicks Theme Toggle Button (Sun / Moon)
    Nav->>App: toggleTheme()
    App->>App: setTheme(prev => prev === 'light' ? 'dark' : 'light')
    App->>DOM: setAttribute('data-theme', 'dark')
    App->>Storage: setItem('apro_theme', 'dark')
    DOM-->>User: CSS variables switch from Ivory to Charcoal palette instant 0ms transition
```
- **Files Involved:** `src/App.jsx` (lines 343–363), `src/components/Navbar.jsx` (lines 140–160), `src/App.css` (lines 1–150).

Turn to [09_VIVA_QUESTION_BANK.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/09_VIVA_QUESTION_BANK.md) to practice the complete 130-question viva question bank.
