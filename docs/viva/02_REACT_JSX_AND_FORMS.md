# Pro Nutrition — React 19, JSX & Forms Audit
## 02. Component Architecture, Hooks, State Lifecycle & 10 Forms Audit

---

### 1. React 19 Component Inventory & Audit Matrix

Every user interface element in Pro Nutrition is built as an ECMAScript 6 (ES6) **functional component** adhering to React 19 architecture. No class components exist in the codebase.

The matrix below provides an exhaustive audit of all 22 components across `src/`:

| Component File | Props Accepted | Hooks Used | Local State Maintained | Contexts Consumed | Child Components Rendered | API Service Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`App.jsx`** (App / AppContent) | None (App), `theme`, `toggleTheme`, `showToast` (AppContent) | `useState`, `useEffect`, `useCallback`, `useMemo`, `useRef` | `products`, `loading`, `error`, `selectedCategory`, `searchQuery`, `sortBy`, `activeModalProduct`, `isSearchOpen`, `isCheckoutOpen`, `isAccountOpen`, `accountTab`, `toast`, `theme` | `useAuth`, `useCart`, `useWishlist` | `Navbar`, `Hero`, `CategorySection`, `Bestsellers`, `ProductCatalog`, `ProductModal`, `ProteinFinder`, `TrustFeatures`, `AboutSection`, `PromoBanner`, `Footer`, `CartDrawer`, `WishlistDrawer`, `SearchModal`, `Toast`, `AuthModal`, `CheckoutModal`, `AccountModal` | `productService.fetchProducts()` |
| **`Navbar.jsx`** | `onOpenCart`, `onOpenWishlist`, `onOpenSearch`, `onOpenAuth`, `onOpenAccount`, `theme`, `toggleTheme`, `onSelectCategory` | `useState`, `useEffect` | `mobileMenuOpen`, `scrolled`, `categoryDropdownOpen` | `useAuth`, `useCart`, `useWishlist` | Vector brand SVGs, Category dropdown list | None directly (triggers modal openers) |
| **`Hero.jsx`** | `onShopNow`, `onExplore`, `theme` | None | None (stateless presentation) | None | Picture/source elements for dual-theme posters | None |
| **`CategorySection.jsx`** | `onSelectCategory` | None | None | None | 6 Photographic Category cards | None |
| **`Bestsellers.jsx`** | `products`, `onSelectProduct`, `onAddToCart` | None | None | None | `ProductCard` (mapped list) | None |
| **`ProductCatalog.jsx`** | `products`, `loading`, `error`, `onRetry`, `categories`, `selectedCategory`, `onSelectCategory`, `searchQuery`, `onSearchChange`, `sortBy`, `onSortChange`, `onQuickView`, `onAddToCart`, `wishlistIds`, `onToggleWishlist`, `catalogRef` | None | None | None | `ProductCard` (mapped list) | None |
| **`ProductCard.jsx`** | `product`, `onQuickView`, `onAddToCart` | None | None | `useWishlist` | `ProductImage` | None |
| **`ProductImage.jsx`** | `product`, `alt`, `className` | `useState` | `imageLoaded`, `imageError` | None | `ProductVisual` (fallback) | None |
| **`ProductVisual.jsx`** | `visual`, `className` | None | None | None | SVG / CSS packaging bottle/tub | None |
| **`ProductModal.jsx`** | `product`, `isOpen`, `onClose`, `onAddToCart`, `onShowToast` | `useState`, `useEffect`, `useCallback` | `activeTab`, `selectedVariantSku`, `quantity`, `reviews`, `loadingReviews`, `reviewsPage`, `reviewsTotalPages`, `reviewsStats`, `isWriting`, `isEditing`, `editingReviewId`, `formRating`, `formTitle`, `formComment`, `formError`, `isSubmitting`, `eligibility`, `checkingEligibility` | `useAuth`, `useWishlist` | `ProductImage` | `reviewService.*` (`getProductReviews`, `checkReviewEligibility`, `createReview`, `updateReview`, `deleteReview`) |
| **`ProteinFinder.jsx`** | `products`, `onSelectProduct` | `useState` | `currentStep`, `answers`, `recommendation` | None | Product recommendation preview card | None |
| **`AboutSection.jsx`** | None | None | None | None | Editorial typography layout | None |
| **`TrustFeatures.jsx`** | None | None | None | None | 4 Value proposition cards | None |
| **`PromoBanner.jsx`** | None | None | None | None | Animated marquee ticker strip | None |
| **`Footer.jsx`** | None | `useState` | `newsletterEmail`, `newsletterSubscribed` | None | Brand logo, footer links, newsletter form | None |
| **`Toast.jsx`** | `toast` (`{ message, type }`), `onClose` | None | None | None | Toast notification floating card | None |
| **`CartDrawer.jsx`** | `isOpen`, `onClose`, `onCheckout` | None | None | `useCart`, `useAuth` | `ProductImage` | Cart methods consumed from `CartContext` |
| **`WishlistDrawer.jsx`**| `isOpen`, `onClose`, `onAddToCart`, `onRemoveWishlist`, `onExploreShop` | None | None | `useWishlist` | `ProductImage` | Wishlist methods consumed from `WishlistContext` |
| **`SearchModal.jsx`** | `isOpen`, `onClose`, `products`, `onSelectProduct`, `onViewAllResults` | `useState`, `useEffect`, `useRef` | `searchTerm` | None | `ProductImage` | None (filters memory catalog) |
| **`AuthModal.jsx`** | `onShowToast` | `useState`, `useEffect` | `loginForm`, `registerForm`, `showAddressFields`, `forgotEmail`, `otpCode`, `newPassword`, `confirmPassword`, `showPassword`, `showNewPassword`, `loading`, `errorMessage`, `successMessage`, `resendCooldown` | `useAuth` | None | Auth methods consumed from `AuthContext` |
| **`CheckoutModal.jsx`**| `isOpen`, `onClose`, `onOpenAuth`, `onShowToast` | `useState`, `useEffect`, `useRef` | `savedAddresses`, `selectedAddressMode`, `selectedAddressId`, `shippingAddress`, `validationErrors`, `isSubmitting`, `errorMessage`, `confirmedOrder` | `useAuth`, `useCart` | None | `userService.getAddresses`, `orderService.createOrder`, `orderService.getMyOrders` |
| **`AccountModal.jsx`** | `isOpen`, `onClose`, `initialTab`, `onShowToast` | `useState`, `useEffect`, `useCallback` | `activeTab`, `profileForm`, `profileSaving`, `profileError`, `profileSuccess`, `addresses`, `loadingAddresses`, `addressFormOpen`, `editingAddressId`, `addressForm`, `addressErrors`, `addressSaving`, `addressActionMsg`, `orders`, `loadingOrders`, `selectedOrder`, `cancellingOrderNumber` | `useAuth` | None | `userService.*` (`updateProfile`, `getAddresses`, `addAddress`, `updateAddress`, `deleteAddress`, `setDefaultAddress`), `orderService.*` (`getMyOrders`, `cancelOrder`) |

---

### 2. Core React Concepts Demonstrated in Source Code

#### 2.1 JSX (JavaScript XML)
JSX is a syntax extension for JavaScript that allows developers to write declarative HTML-like element trees within JavaScript code. The Vite React plugin (`@vitejs/plugin-react`) transpiles JSX into `React.createElement` or modern JSX runtime calls (`jsx(...)`).

**Real Project Example (`src/components/ProductCard.jsx`, lines 61–85):**
```jsx
return (
  <div className="product-card" data-slug={product.slug}>
    <div className="product-card-media" onClick={() => onQuickView(product)}>
      <ProductImage product={product} alt={product.name} />
      {product.bestseller && <span className="badge-bestseller">BESTSELLER</span>}
      <button 
        className={`wishlist-heart-btn ${inWishlist ? 'active' : ''}`}
        onClick={handleHeartClick}
        aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
      >
        <svg viewBox="0 0 24 24" fill={inWishlist ? "currentColor" : "none"}>
          <path d="..." />
        </svg>
      </button>
    </div>
    ...
  </div>
);
```
*Viva Point:* Note how JSX allows dynamic JavaScript expressions inside curly braces `{...}`, attribute interpolation (`className={...}`), and conditional embedding of elements (`{product.bestseller && ...}`).

---

#### 2.2 Props vs State
- **Props (Properties):** Immutable data passed downwards from parent components to child components (e.g., `<ProductCard product={p} onAddToCart={...} />`). A child cannot modify the props it receives.
- **State:** Mutable, encapsulated data managed internally within a component using the `useState` hook. When state updates via its setter function, React schedules a component re-render.

**Real Project Example (`src/components/ProductModal.jsx`, lines 24–40):**
```jsx
// Props received from App.jsx:
export default function ProductModal({ product, isOpen, onClose, onAddToCart, onShowToast }) {
  // Local mutable state:
  const [selectedVariantSku, setSelectedVariantSku] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('overview');
  ...
```

---

#### 2.3 React Hooks Used in Pro Nutrition

##### `useState`
Declares state variables. Returns a tuple: `[currentState, stateUpdaterFunction]`.
*Example (`src/App.jsx`, line 57):*
```javascript
const [selectedCategory, setSelectedCategory] = useState('all');
```

##### `useEffect`
Performs side effects (data fetching, DOM listeners, timers, body class manipulation) after component render.
*Example (`src/components/CheckoutModal.jsx`, lines 162–177):*
```javascript
useEffect(() => {
  if (!isOpen) return;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && !isSubmitting) {
      handleModalClose();
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  document.body.classList.add('modal-open');

  // Cleanup function: runs on unmount or before next effect run
  return () => {
    window.removeEventListener('keydown', handleKeyDown);
    document.body.classList.remove('modal-open');
  };
}, [isOpen, isSubmitting]);
```
*Viva Point:* Highlight the cleanup function returned by `useEffect`. If event listeners and `document.body` classes are not cleaned up, it creates memory leaks and locks the page scroll permanently!

##### `useContext`
Consumes values provided higher up in the component tree by a React Context Provider without prop drilling.
*Example (`src/context/CartContext.jsx`, lines 432–436):*
```javascript
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
```

##### `useCallback`
Returns a memoized version of a callback function that only changes if one of its dependencies has changed. Prevents unnecessary re-renders of child components that receive functions as props.
*Example (`src/App.jsx`, lines 62–74):*
```javascript
const loadProducts = useCallback(async () => {
  setLoading(true);
  setError(null);
  try {
    const data = await fetchProducts();
    setProducts(data);
  } catch (err) {
    setError("Unable to load products. Please try again.");
  } finally {
    setLoading(false);
  }
}, []); // Empty dependency array: stable function reference
```

##### `useMemo`
Memoizes the result of an expensive calculation. Only re-computes when dependencies change.
*Example (`src/App.jsx`, lines 112–130):*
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

##### `useRef`
Creates a mutable ref object whose `.current` property persists across renders without triggering a re-render when mutated. Used for:
1. Direct DOM node access (`catalogRef = useRef(null)` for smooth scrolling).
2. Mutable instance variables that must survive renders without re-rendering (`idempotencyKeyRef = useRef(null)` in `CheckoutModal.jsx`, line 55).

---

#### 2.4 List Rendering and the `key` Prop
When rendering an array of elements in React with `.map()`, each child element must have a unique `key` prop.
*Why is `key` necessary?* React's reconciliation algorithm uses the `key` to identify which items have changed, been added, or been removed. Using array indices (`index`) is an anti-pattern when lists can re-order or filter, because it causes state bugs in child components. Pro Nutrition strictly uses persistent unique identifiers like `product._id`, `product.slug`, or `item.variantSku`.

*Real Project Example (`src/components/ProductCatalog.jsx`, lines 162–174):*
```jsx
<div className="product-grid">
  {filteredProducts.map((product) => (
    <ProductCard
      key={product.slug}
      product={product}
      onQuickView={onQuickView}
      onAddToCart={onAddToCart}
    />
  ))}
</div>
```

---

### 3. Exhaustive Audit of All 10 Forms

#### Form 1: Customer Login Form
- **JSX Location:** `src/components/AuthModal.jsx`, lines 315–385 (`authModalView === 'login'`).
- **State Variables:** `loginForm` (`{ email: '', password: '' }`), `loading`, `errorMessage`, `showPassword`.
- **`onChange` Mechanism:** Controlled inputs.
  ```jsx
  <input 
    type="email" 
    value={loginForm.email} 
    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} 
  />
  ```
- **`onSubmit` Handler:** `handleLoginSubmit` (lines 94–121). Calls `e.preventDefault()`.
- **Validation Rules:**
  - Email: non-empty, regex `/^\S+@\S+\.\S+$/`.
  - Password: non-empty.
- **Request Flow:** `login({ email, password })` in `AuthContext` -> `authService.login()` -> `POST /api/v1/auth/login`.
- **UI Update:** Sets `res.user`, synchronizes CSRF cookie, shows toast, closes modal via `closeAuthModal()`, resets form.
- **Error Handling:** Sets `errorMessage` state, renders red alert banner inside modal, stops loading spinner.

---

#### Form 2: Customer Registration Form
- **JSX Location:** `src/components/AuthModal.jsx`, lines 388–520 (`authModalView === 'register'`).
- **State Variables:** `registerForm` (`{ name, email, password, mobile, street, city, state, pincode }`), `showAddressFields`, `loading`, `errorMessage`.
- **`onSubmit` Handler:** `handleRegisterSubmit` (lines 124–181). Calls `e.preventDefault()`.
- **Validation Rules:**
  - Name: `trim().length >= 2`.
  - Email: regex `/^\S+@\S+\.\S+$/`.
  - Password: `password.length >= 6`.
  - Mobile (optional): regex `/^[0-9+ -]{7,15}$/`.
- **Request Flow:** `register(payload)` in `AuthContext` -> `POST /api/v1/auth/register`.
- **UI Update:** Stores authenticated user in context, merges guest cart/wishlist, displays toast notification.

---

#### Form 3: Forgot Password Request Form
- **JSX Location:** `src/components/AuthModal.jsx`, lines 523–575 (`authModalView === 'forgot-password'`).
- **State Variables:** `forgotEmail`, `loading`, `errorMessage`, `successMessage`, `resendCooldown`.
- **`onSubmit` Handler:** `handleForgotSubmit` (lines 184–208). Calls `e.preventDefault()`.
- **Validation Rules:** Valid email syntax.
- **Request Flow:** `authService.forgotPassword(email)` -> `POST /api/v1/auth/forgot-password`.
- **UI Update:** Starts 60-second cooldown timer, transitions view to `'verify-otp'` after 1.4 seconds.

---

#### Form 4: OTP Verification Form
- **JSX Location:** `src/components/AuthModal.jsx`, lines 578–650 (`authModalView === 'verify-otp'`).
- **State Variables:** `otpCode`, `forgotEmail`, `loading`, `errorMessage`, `successMessage`, `resendCooldown`.
- **`onSubmit` Handler:** `handleVerifyOtpSubmit` (lines 211–232). Calls `e.preventDefault()`.
- **Validation Rules:** Exactly 6 digits numeric (`/^\d{6}$/`).
- **Request Flow:** `authService.verifyOtp(email, otp)` -> `POST /api/v1/auth/verify-otp`.
- **UI Update:** Receives `pronutrition.reset_auth` cookie; transitions view to `'reset-password'` after 800ms.

---

#### Form 5: Password Reset Form
- **JSX Location:** `src/components/AuthModal.jsx`, lines 653–740 (`authModalView === 'reset-password'`).
- **State Variables:** `newPassword`, `confirmPassword`, `showNewPassword`, `loading`, `errorMessage`.
- **`onSubmit` Handler:** `handleResetPasswordSubmit` (lines 251–281). Calls `e.preventDefault()`.
- **Validation Rules:** `newPassword.length >= 6` and `newPassword === confirmPassword`.
- **Request Flow:** `authService.resetPassword(email, newPassword)` -> `POST /api/v1/auth/reset-password`.
- **UI Update:** Clears reset cookie, shows toast, redirects user back to `'login'` view.

---

#### Form 6: Customer Profile Editing Form
- **JSX Location:** `src/components/AccountModal.jsx`, lines 400–470 (`activeTab === 'profile'`).
- **State Variables:** `profileForm` (`{ name, mobile }`), `profileSaving`, `profileError`, `profileSuccess`.
- **`onSubmit` Handler:** `handleProfileSubmit` (lines 141–174). Calls `e.preventDefault()`.
- **Validation Rules:** Name length >= 2; phone sanitized digits between 10 and 15 digits.
- **Request Flow:** `userService.updateProfile({ name, mobile })` -> `PATCH /api/v1/user/profile`.
- **UI Update:** Re-synchronizes `AuthContext` user state via `refreshUser()`, displays inline green confirmation message.

---

#### Form 7: Saved Delivery Address Form (Add / Edit)
- **JSX Location:** `src/components/AccountModal.jsx`, lines 550–720 (Address Modal Drawer).
- **State Variables:** `addressForm` (`{ name, phone, street, city, state, pincode, country, isDefault }`), `editingAddressId`, `addressErrors`, `addressSaving`.
- **`onSubmit` Handler:** `handleSaveAddressSubmit` (lines 229–261). Calls `e.preventDefault()`.
- **Validation Rules:** Explicit field validation returning per-input error strings in `addressErrors` object:
  - `name`: min 2 characters.
  - `phone`: 10-digit number.
  - `street`: min 3 characters.
  - `city` and `state`: min 2 characters.
  - `pincode`: 6-digit postal code.
- **Request Flow:** Calls `userService.addAddress(addressForm)` (`POST /api/v1/user/addresses`) or `userService.updateAddress(id, addressForm)` (`PATCH /api/v1/user/addresses/:id`).
- **UI Update:** Updates addresses list in state, closes address sub-drawer, displays toast.

---

#### Form 8: Express COD Checkout Form
- **JSX Location:** `src/components/CheckoutModal.jsx`, lines 480–680.
- **State Variables:** `shippingAddress` (`{ name, phone, street, city, state, pincode, country }`), `selectedAddressMode` (`'saved'` vs `'custom'`), `selectedAddressId`, `validationErrors`, `isSubmitting`, `errorMessage`, `confirmedOrder`.
- **`onSubmit` Handler:** `handleSubmitOrder` (lines 270–345). Calls `e.preventDefault()`.
- **Idempotency Protection:** Reads stable `idempotencyKeyRef.current` (UUID v4), writes key to `sessionStorage` for crash recovery, rotates key whenever user modifies inputs.
- **Request Flow:** `orderService.createOrder({ shippingAddress, idempotencyKey })` -> `POST /api/v1/orders`.
- **UI Update:** Renders Order Confirmation receipt screen with order number and tracking status, clears cart via `refreshCart()`, removes pending key from `sessionStorage`.

---

#### Form 9: Product Review & Rating Submission Form
- **JSX Location:** `src/components/ProductModal.jsx`, lines 580–710 (`isWriting === true`).
- **State Variables:** `formRating` (1 to 5), `formTitle`, `formComment`, `isEditing`, `editingReviewId`, `isSubmitting`, `formError`.
- **`onSubmit` Handler:** `handleSubmitReview` (lines 181–230). Calls `e.preventDefault()`.
- **Validation Rules:**
  - `rating`: integer between 1 and 5.
  - `comment`: length between 5 and 2000 characters.
- **Request Flow:** Calls `reviewService.createReview()` (`POST /api/v1/products/:slug/reviews`) or `reviewService.updateReview()` (`PATCH /api/v1/products/:slug/reviews/:id`).
- **UI Update:** Closes write form, re-fetches product reviews list, re-checks verified purchase eligibility, displays success toast.

---

#### Form 10: Product Search & Filter Controls
- **JSX Location:**
  - `src/components/SearchModal.jsx`, lines 80–120: Predictive live search modal with auto-focused search box.
  - `src/components/ProductCatalog.jsx`, lines 33–80: Live catalog filter bar containing search input, category pill buttons, and sort dropdown.
- **State Variables:** `searchQuery`, `selectedCategory`, `sortBy` (in `App.jsx`, passed down as props).
- **`onChange` Handlers:**
  - Input: `(e) => onSearchChange(e.target.value)`
  - Category Pills: `() => onSelectCategory(cat.id)`
  - Sort Select: `(e) => onSortChange(e.target.value)`
- **Immediate UI Update:** Does not require form submission or page reload; filtered list is recalculated instantly in memory via `useMemo`.

---

### 4. Controlled vs Uncontrolled Components Deep-Dive

In React, form inputs are either **controlled** or **uncontrolled**:
- **Uncontrolled:** The DOM itself maintains form input state (e.g., using `ref` to read `inputRef.current.value` on submit).
- **Controlled (Used in Pro Nutrition):** React component state is the single source of truth for the input's value. The input receives its current value via the `value` prop and notifies React of changes via the `onChange` event handler.

#### Code Evidence from `CheckoutModal.jsx` (lines 530–545):
```jsx
<div className="checkout-field">
  <label htmlFor="shipping-name" className="checkout-field-label">Full Name *</label>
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
</div>
```
*Why Pro Nutrition Uses Controlled Inputs:*
1. **Instant Validation:** Can validate inputs on every keystroke or blur.
2. **Conditional Disabling:** Fields can be easily disabled during network submission (`disabled={isSubmitting}`).
3. **Dynamic Autofill:** Pre-filling saved addresses updates state cleanly without DOM query selectors.
4. **Error Highlighting:** Can dynamically append the CSS class `input-error` based on `validationErrors.name`.

Turn to [03_NODE_EXPRESS_BACKEND.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/03_NODE_EXPRESS_BACKEND.md) to study the Express 5 backend server lifecycle and middleware pipeline.
