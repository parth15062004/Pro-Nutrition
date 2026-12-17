# Pro Nutrition — Complete Technical Viva Question Bank
## 09. 130 Categorized Questions and Examiner-Ready Answers

---

### Section 1: General Web Technologies (Questions 1 – 15)

#### Q1: What happens under the hood when a user types `http://localhost:5173` into the browser?
**Viva-Ready Answer:** The browser initiates a request to the local loopback network interface (`127.0.0.1`) on port 5173. The Vite development server accepts the TCP connection and responds with the initial `index.html` document. The browser parses the HTML, encounters the `<script type="module" src="/src/main.jsx">` tag, fetches the ES modules, executes React's `createRoot`, and mounts the application into `<div id="root">`.

#### Q2: What is the difference between client-side rendering (CSR) and server-side rendering (SSR)?
**Viva-Ready Answer:** In CSR (used by Pro Nutrition via Vite + React), the server delivers a minimal HTML shell and a JavaScript bundle; the browser executes the JavaScript to build the DOM and fetch data asynchronously. In SSR (like Next.js), the server executes the React component tree on each request and delivers a fully populated HTML document to the browser.

#### Q3: What is the Single-Origin Policy (SOP)?
**Viva-Ready Answer:** SOP is a fundamental browser security mechanism that restricts scripts loaded from one origin (`protocol + domain + port`) from reading or modifying data from another origin unless the target origin explicitly permits it via CORS headers.

#### Q4: What is CORS (Cross-Origin Resource Sharing)?
**Viva-Ready Answer:** CORS is an HTTP-header based security protocol that allows a server to specify which foreign origins are permitted to access its resources.
*Project Context:* In `backend/server.js`, Express explicitly allows origins `http://localhost:5173` and `http://localhost:5174` with `credentials: true`.

#### Q5: What is the difference between synchronous and asynchronous code execution in web browsers?
**Viva-Ready Answer:** Synchronous code executes sequentially on the single main thread, blocking subsequent operations until the current one finishes. Asynchronous code (using Promises, `async/await`, or callbacks) delegates tasks like HTTP network requests or timers to browser background APIs, allowing the main UI thread to remain responsive at 60 frames per second.

#### Q6: What is the JavaScript Event Loop?
**Viva-Ready Answer:** The Event Loop is the runtime orchestration mechanism that constantly monitors the Call Stack and the Task Queues. When the Call Stack is empty, it first processes all microtasks (Promise callbacks, `queueMicrotask`), and then takes the oldest macrotask (timers, DOM events, network I/O) from the task queue.

#### Q7: What are HTTP headers and what are they used for?
**Viva-Ready Answer:** HTTP headers are colon-separated key-value metadata pairs sent in HTTP request and response packets. They communicate content types (`Content-Type: application/json`), authentication credentials (`Authorization`, `Cookie`), caching directives, origin permissions, and security policies.

#### Q8: What is the difference between HTTP and HTTPS?
**Viva-Ready Answer:** HTTP transmits data in cleartext over TCP, making it vulnerable to interception and eavesdropping. HTTPS wraps HTTP in Transport Layer Security (TLS/SSL), providing symmetric encryption, data integrity, and server authentication via cryptographic certificates.

#### Q9: What is the difference between WebSockets and standard HTTP?
**Viva-Ready Answer:** HTTP is a unidirectional, request-response protocol over transient connections. WebSockets establish an open, persistent, full-duplex bidirectional TCP connection over which client and server can push messages with near-zero overhead.

#### Q10: What are browser cookies and how do they differ from `localStorage`?
**Viva-Ready Answer:** Cookies are small key-value strings (max 4KB) automatically transmitted by the browser in the `Cookie` header on matching HTTP requests; they support security attributes like `HttpOnly` and `SameSite`. `localStorage` is a client-side storage API (up to 5–10MB) accessible exclusively via JavaScript that is never automatically transmitted to the server.

#### Q11: What is a progressive web application (PWA)?
**Viva-Ready Answer:** A PWA is a web application built using web technologies that leverages Service Workers, Web App Manifests, and caching strategies to provide an app-like experience, including offline access, background push notifications, and home-screen installation.

#### Q12: What is the Document Object Model (DOM)?
**Viva-Ready Answer:** The DOM is a platform-independent, object-oriented tree representation of an HTML document created by the browser engine. Every HTML tag becomes a programmatic node object exposing methods (`querySelector`, `addEventListener`) for JavaScript manipulation.

#### Q13: What is DNS (Domain Name System)?
**Viva-Ready Answer:** DNS is the hierarchical internet directory service that translates human-readable domain names (e.g., `pronutrition.com`) into machine-routable IP addresses (e.g., `142.250.190.46`).

#### Q14: What is Content Delivery Network (CDN)?
**Viva-Ready Answer:** A CDN is a globally distributed network of proxy edge servers that cache static assets (images, stylesheets, JavaScript bundles, fonts) geographically close to end users to reduce latency, decrease server load, and improve Largest Contentful Paint (LCP).

#### Q15: What is MIME type (Media Type)?
**Viva-Ready Answer:** A MIME type is a standardized two-part identifier communicated via the `Content-Type` header (e.g., `application/json`, `text/html`, `image/webp`) that instructs the receiver how to decode and render the payload bytes.

---

### Section 2: HTML5 and CSS3 (Questions 16 – 30)

#### Q16: What is Semantic HTML and why is it important in Pro Nutrition?
**Viva-Ready Answer:** Semantic HTML uses tags that convey the meaning of the enclosed content (e.g., `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`) rather than generic `<div>` tags. It improves accessibility for screen readers (ARIA), enhances search engine indexing (SEO), and provides predictable DOM structure.

#### Q17: What is the CSS Box Model?
**Viva-Ready Answer:** The CSS Box Model represents the rectangular space occupied by every rendered DOM element. It consists of four concentric layers from inside out: **Content**, **Padding** (inner spacing), **Border**, and **Margin** (outer spacing separating adjacent boxes).

#### Q18: What is the difference between `box-sizing: content-box` and `box-sizing: border-box`?
**Viva-Ready Answer:** With `content-box` (browser default), declared `width` applies only to the content area; adding padding or borders increases the element's total rendered width. With `border-box` (used across `src/index.css`), declared `width` includes content, padding, and borders, making responsive grid calculations reliable.

#### Q19: What is CSS Specificity and how is it calculated?
**Viva-Ready Answer:** Specificity is the weight assigned to a CSS selector determining which style rule applies when declarations conflict. It is calculated as a 4-part tuple:
$$\text{Inline styles (1000)} > \text{IDs (100)} > \text{Classes / Attributes / Pseudo-classes (10)} > \text{Elements / Pseudo-elements (1)}$$

#### Q20: What are CSS Custom Properties (Variables) and how are they used in Pro Nutrition?
**Viva-Ready Answer:** CSS Variables are entities defined using `--variable-name` syntax that can be inherited and dynamically accessed using `var(--variable-name)`.
*Project Usage:* In `src/App.css`, colors and shadows are declared under `:root` and `[data-theme="dark"]` (`--bg-surface`, `--text-primary`, `--accent-primary`), enabling instantaneous light/dark theme switching without reloading styles.

#### Q21: What is the difference between CSS Flexbox and CSS Grid?
**Viva-Ready Answer:** Flexbox is primarily a **one-dimensional** layout system (rows OR columns) optimized for component-level alignment and distribution (e.g., Navbar links, button groups). CSS Grid is a **two-dimensional** layout system (rows AND columns simultaneously) designed for page-level structural layouts (e.g., the product catalog grid).

#### Q22: What are the differences between `position: relative`, `absolute`, `fixed`, and `sticky`?
**Viva-Ready Answer:**
- `relative`: Element remains in normal document flow, offset relative to its normal position.
- `absolute`: Element is removed from normal flow and positioned relative to its closest positioned ancestor.
- `fixed`: Positioned relative to the browser viewport; remains stationary during page scroll (used for modals and Toast).
- `sticky`: Hybrid; behaves as `relative` until a scroll threshold is crossed, then sticks like `fixed`.

#### Q23: How do CSS Media Queries work?
**Viva-Ready Answer:** Media queries use the `@media` rule to conditionally apply CSS blocks based on device characteristics such as viewport width, height, or color-scheme preference (e.g., `@media (max-width: 768px) { ... }`).

#### Q24: What is CSS z-index and what is a Stacking Context?
**Viva-Ready Answer:** `z-index` specifies the z-order (stacking depth) of overlapping positioned elements. It only works on elements with a `position` other than `static`. A Stacking Context is an isolated three-dimensional layer created by properties like `opacity < 1`, `transform`, or `z-index` on positioned elements; child `z-index` values cannot escape their parent stacking context.

#### Q25: How does Pro Nutrition optimize web font loading?
**Viva-Ready Answer:** In `index.html`, fonts (`Barlow Condensed` and `Manrope`) are preconnected via `<link rel="preconnect" href="https://fonts.googleapis.com">` with `display=swap`. This ensures text renders immediately using system fallback fonts while web fonts download, preventing the Flash of Invisible Text (FOIT).

#### Q26: What is the difference between `display: none` and `visibility: hidden`?
**Viva-Ready Answer:** `display: none` completely removes the element from the layout flow as if it did not exist in the DOM (occupies zero space). `visibility: hidden` hides the element visually, but the element still preserves its dimensions, margins, and space in the layout.

#### Q27: How is modal dialog background blur achieved in CSS?
**Viva-Ready Answer:** Using the CSS `backdrop-filter: blur(8px)` property on the `.modal-backdrop` overlay element, supported by fallback semi-transparent rgba/hsla background colors.

#### Q28: What is Responsive Web Design and what is mobile-first design?
**Viva-Ready Answer:** Responsive Web Design ensures an application adapts gracefully across all screen sizes using fluid percentage widths, flexible images, and media queries. Mobile-first design authors baseline CSS for small screens first, using `@media (min-width: ...)` to progressively enhance layouts for desktop displays.

#### Q29: What is the difference between `rem` and `em` units?
**Viva-Ready Answer:** `rem` (Root EM) is always relative to the font-size of the root `<html>` element (typically 16px). `em` is relative to the font-size of its immediate parent element, which can compound unpredictably in nested hierarchies.

#### Q30: What is the purpose of `<meta name="viewport" content="width=device-width, initial-scale=1.0">`?
**Viva-Ready Answer:** It instructs mobile browser engines to set the viewport width equal to the physical screen width of the device and prevents mobile browsers from rendering the page at a virtual 980px desktop resolution with tiny scaled-down text.

---

### Section 3: Modern JavaScript (ES6+) (Questions 31 – 45)

#### Q31: What are the differences between `var`, `let`, and `const`?
**Viva-Ready Answer:** `var` is function-scoped, permits re-declaration, and is hoisted with `undefined`. `let` and `const` are block-scoped, cannot be re-declared in the same scope, and reside in the Temporal Dead Zone (TDZ) prior to declaration. `const` additionally prevents re-assignment of the variable binding.

#### Q32: What is a JavaScript Closure?
**Viva-Ready Answer:** A closure is the combination of a function bundled together with references to its surrounding lexical environment. A closure gives an inner function access to an outer function's scope even after the outer function has returned.
*Example:* React hooks like `useState` use closures under the hood to preserve state across successive re-renders.

#### Q33: How do Arrow Functions differ from regular `function` declarations?
**Viva-Ready Answer:** Arrow functions (`() => {}`) do not bind their own `this`, `arguments`, `super`, or `new.target`; they lexically inherit `this` from the enclosing scope. Furthermore, arrow functions cannot be used as constructors with `new`.

#### Q34: What is the difference between `==` and `===`?
**Viva-Ready Answer:** `==` (abstract equality) performs implicit type coercion before comparison (e.g. `'5' == 5` is `true`). `===` (strict equality) compares both value and data type without coercion (e.g. `'5' === 5` is `false`). Pro Nutrition strictly uses `===`.

#### Q35: What is a Promise in JavaScript and what are its three states?
**Viva-Ready Answer:** A Promise is an object representing the eventual completion (or failure) of an asynchronous operation and its resulting value. Its three mutually exclusive states are:
1. `pending`: Initial state, neither fulfilled nor rejected.
2. `fulfilled`: Operation completed successfully (`resolve()`).
3. `rejected`: Operation failed (`reject()`).

#### Q36: How does `async/await` work?
**Viva-Ready Answer:** `async/await` is syntactic sugar built on top of Promises and Generators. An `async` function always returns a Promise. The `await` keyword pauses function execution non-blockingly until the awaited Promise settles, unpacking the fulfilled value or throwing an error on rejection.

#### Q37: What is Destructuring Assignment?
**Viva-Ready Answer:** Destructuring is an ES6 syntax allowing unpacking of properties from objects or items from arrays directly into distinct variables.
*Example:* `const { name, email } = req.body;` or `const [theme, setTheme] = useState('light');`.

#### Q38: What are the Spread (`...`) and Rest (`...`) operators?
**Viva-Ready Answer:** The spread operator expands an iterable (like an array or object) into individual elements (e.g. `{ ...prevForm, email: val }`). The rest operator collects multiple elements into a single array parameter (e.g. `function(...args)`).

#### Q39: What is Optional Chaining (`?.`) and Nullish Coalescing (`??`)?
**Viva-Ready Answer:** Optional chaining (`?.`) short-circuits and evaluates to `undefined` if the target is `null` or `undefined` instead of throwing a TypeError (e.g. `user?.address?.city`). Nullish coalescing (`??`) returns its right-hand operand only when its left-hand operand is `null` or `undefined` (unlike `||`, which triggers on empty strings `""` or `0`).

#### Q40: What are ECMAScript Modules (ESM) and how do they differ from CommonJS (CJS)?
**Viva-Ready Answer:** ESM uses declarative `import` and `export` statements, is statically analyzable at parse time, and is the official standard in modern browsers and Node.js (`"type": "module"`). CommonJS uses runtime dynamic `require()` and `module.exports`, which is synchronous and legacy. Pro Nutrition exclusively uses ESM.

#### Q41: Explain Array methods: `map`, `filter`, `find`, and `reduce`.
**Viva-Ready Answer:**
- `map()`: Returns a new array containing the results of calling a function on every element.
- `filter()`: Returns a new array with all elements that pass a boolean test.
- `find()`: Returns the first element that satisfies a testing function, or `undefined`.
- `reduce()`: Executes a reducer function on each element, accumulating results into a single value (e.g. calculating subtotal in `CheckoutModal.jsx`).

#### Q42: What is the purpose of `crypto.timingSafeEqual()`?
**Viva-Ready Answer:** Standard string comparison operators (`===`) return early upon encountering the first mismatched character, creating subtle latency differences that attackers can exploit via side-channel timing attacks to guess signatures. `timingSafeEqual()` executes in constant time regardless of where the mismatch occurs.

#### Q43: What is JSON (JavaScript Object Notation)?
**Viva-Ready Answer:** JSON is a lightweight, language-agnostic text format for data interchange. It is parsed via `JSON.parse()` into JavaScript memory objects and serialized into strings via `JSON.stringify()`.

#### Q44: What happens if an unhandled Promise rejection occurs in Node.js?
**Viva-Ready Answer:** In modern Node.js versions, unhandled promise rejections emit an `unhandledRejection` event and terminate the Node process with a non-zero exit code, crashing the server. This is why every async Express controller wraps logic in `try/catch` and calls `next(error)`.

#### Q45: What is the difference between synchronous and asynchronous iteration (`for...of` vs `Promise.all`)?
**Viva-Ready Answer:** A sequential `for (const item of items)` loop awaits each asynchronous operation sequentially one after another. `Promise.all([p1, p2, p3])` executes all asynchronous operations concurrently in parallel, settling when all have completed or rejecting immediately on the first failure.

---

### Section 4: React 19 and JSX (Questions 46 – 65)

#### Q46: Why choose React over plain Vanilla JavaScript?
**Viva-Ready Answer:** Vanilla JavaScript requires imperative DOM manipulation (`document.createElement`, `innerHTML`), which becomes fragile and error-prone as state complexity grows. React provides a **declarative, component-based paradigm** where UI automatically updates to reflect underlying state changes via its high-performance reconciliation algorithm.

#### Q47: What is the Virtual DOM and how does React Reconciliation work?
**Viva-Ready Answer:** The Virtual DOM is a lightweight JavaScript object representation of the real DOM kept in memory. When state updates, React generates a new Virtual DOM tree, performs a diffing comparison against the previous tree, and batches the minimal set of physical DOM mutations required, avoiding expensive browser layout recalculations.

#### Q48: What is the difference between a Functional Component and a Class Component?
**Viva-Ready Answer:** Functional components are plain JavaScript functions that accept props and return JSX; they manage state and lifecycle using React Hooks. Class components extend `React.Component` and rely on `this`, `render()`, and lifecycle methods (`componentDidMount`). React 19 exclusively embraces functional components.

#### Q49: What is Prop Drilling and how does Pro Nutrition eliminate it?
**Viva-Ready Answer:** Prop drilling occurs when props must be passed through multiple intermediate components that do not need the data merely to deliver it to a deeply nested child. Pro Nutrition eliminates prop drilling by using React Context (`AuthContext`, `CartContext`, `WishlistContext`), allowing any component in the tree to consume state directly via hooks.

#### Q50: What are the Rules of Hooks in React?
**Viva-Ready Answer:**
1. Only call hooks at the **top level** of functional components or custom hooks. Never call hooks inside loops, conditions, or nested functions.
2. Only call hooks from React function components or custom hook functions.

#### Q51: How does React know which state belongs to which `useState` call?
**Viva-Ready Answer:** React relies on the stable call order of hooks during component rendering. Internally, React maintains a linked list of hook records associated with the component fiber node. Calling hooks conditionally would corrupt this pointer sequence.

#### Q52: Why is the dependency array in `useEffect` so critical?
**Viva-Ready Answer:** The dependency array instructs React when to re-run the effect:
- Omitted: Runs after *every single render*.
- Empty `[]`: Runs *once* after initial mount.
- `[a, b]`: Runs on mount and whenever `a` or `b` referentially changes.
Omitting dependencies leads to stale closures, while including unstable objects without memoization causes infinite re-render loops.

#### Q53: What is the purpose of the cleanup function in `useEffect`?
**Viva-Ready Answer:** It allows components to clean up side effects before the component unmounts or before the effect runs again. Crucial for canceling subscriptions, clearing timers (`clearTimeout`), removing global window event listeners, and resetting body classes (`modal-open`).

#### Q54: What is the difference between `useCallback` and `useMemo`?
**Viva-Ready Answer:** `useMemo` caches the **computed return value** of a function: `useMemo(() => computeValue(a), [a])`. `useCallback` caches the **function instance itself** to ensure reference stability: `useCallback(() => doSomething(a), [a])`. In fact, `useCallback(fn, deps)` is equivalent to `useMemo(() => fn, deps)`.

#### Q55: What is `useRef` and when should you use it instead of `useState`?
**Viva-Ready Answer:** `useRef` returns a mutable object `{ current: initialValue }` that persists across renders. Unlike `useState`, mutating `.current` does **not** trigger a component re-render. It is used for directly referencing DOM nodes and storing mutable instance variables like timers or idempotency keys (`idempotencyKeyRef`).

#### Q56: What is a Controlled Component in React?
**Viva-Ready Answer:** A controlled component is a form element (like `<input>`, `<textarea>`, `<select>`) whose displayed value is bound to and governed by React state via the `value` prop, with changes reported through the `onChange` callback.

#### Q57: Why is calling `e.preventDefault()` necessary inside form submit handlers?
**Viva-Ready Answer:** In standard HTML, submitting a form triggers the default browser behavior of serializing inputs into URL parameters and reloading or navigating the page. `e.preventDefault()` suppresses this default browser navigation, allowing React to handle submission asynchronously via `fetch()`.

#### Q58: What is Conditional Rendering in React?
**Viva-Ready Answer:** Rendering different UI elements based on logical conditions using JavaScript syntax, such as ternary operators (`condition ? <ComponentA /> : <ComponentB />`), logical AND (`condition && <Component />`), or early returns (`if (!isOpen) return null;`).

#### Q59: Why should array indices never be used as `key` props when list items can change?
**Viva-Ready Answer:** If items in a list are reordered, filtered, or deleted, using array indices confuses React's reconciliation engine. React matches the old index `0` to the new index `0`, preserving local state (like input focus or checkbox states) on the wrong physical item. Always use stable unique IDs (`product.slug`, `variant.sku`).

#### Q60: What is the React StrictMode component?
**Viva-Ready Answer:** Declared in `src/main.jsx` (`<StrictMode>`), it is a development-only tool that highlights potential problems: it intentionally double-invokes component render cycles and effects in development to detect impure functions, missing cleanups, and deprecated API usage.

#### Q61: What is SyntheticEvent in React?
**Viva-Ready Answer:** SyntheticEvent is React's cross-browser wrapper around the browser's native DOM event. It normalizes event behavior so that events function identically across Chrome, Firefox, Safari, and Edge.

#### Q62: How does Pro Nutrition manage global Toast notifications?
**Viva-Ready Answer:** In `src/App.jsx`, a centralized `toast` state `{ message, type }` is managed alongside a timer ref `toastTimeoutRef`. A memoized `showToast` function is passed to providers and components, which renders `<Toast />` floating at the top of the viewport.

#### Q63: What happens when you update state with its current identical value?
**Viva-Ready Answer:** React uses `Object.is()` comparison. If the new state value is referentially identical to the current state, React bails out of re-rendering the component and its children entirely.

#### Q64: How does Pro Nutrition lock body scrolling when a modal opens?
**Viva-Ready Answer:** In `useEffect` inside modals (`AuthModal.jsx`, `CheckoutModal.jsx`, `AccountModal.jsx`), the component executes `document.body.classList.add('modal-open')` on mount and removes it in the effect cleanup return function. In `src/App.css`, `.modal-open` specifies `overflow: hidden`.

#### Q65: What is the purpose of `React.createRoot` introduced in React 18/19?
**Viva-Ready Answer:** `createRoot` (invoked in `src/main.jsx`) replaces legacy `ReactDOM.render()`. It initializes the concurrent rendering engine in React, enabling concurrent transitions, automatic batching of state updates, and suspense features.

---

### Section 5: Node.js and Express 5 (Questions 66 – 80)

#### Q66: What is Node.js?
**Viva-Ready Answer:** Node.js is an open-source, cross-platform JavaScript runtime environment built on Google Chrome's V8 engine that executes JavaScript code outside a web browser, typically for building scalable server-side network applications.

#### Q67: What is Express and why use Express 5?
**Viva-Ready Answer:** Express is a minimal, unopinionated web framework for Node.js that provides robust routing, middleware infrastructure, and HTTP helpers. Pro Nutrition uses modern Express 5 (`^5.2.1`), which natively handles unhandled promise rejections in async route handlers without requiring third-party async-wrapper libraries.

#### Q68: What is Express Middleware?
**Viva-Ready Answer:** Middleware functions are functions that have access to the Request object (`req`), the Response object (`res`), and the `next` function in the application’s request-response cycle. They can execute code, modify request/response objects, terminate requests, or call `next()`.

#### Q69: Explain the signature of Express error-handling middleware.
**Viva-Ready Answer:** Error-handling middleware must explicitly declare **four parameters**: `(err, req, res, next)`. If you omit any parameter, Express will treat it as standard middleware. Express automatically forwards errors passed to `next(err)` directly to this function.

#### Q70: What is the difference between `app.use()` and `app.get()`?
**Viva-Ready Answer:** `app.use()` mounts middleware across all HTTP methods on the specified path prefix (or globally if path is omitted). `app.get()` mounts a handler specifically and exclusively for `GET` requests matching the exact path pattern.

#### Q71: How does Express Router help modularize Pro Nutrition?
**Viva-Ready Answer:** `express.Router()` creates isolated, mini-middleware and routing instances. Pro Nutrition separates concerns into dedicated modules (`authRoutes`, `productRoutes`, `cartRoutes`, `orderRoutes`, `userRoutes`) that are mounted onto specific path prefixes in `server.js`.

#### Q72: What does `{ mergeParams: true }` do in Express Router?
**Viva-Ready Answer:** In `backend/routes/reviewRoutes.js`, `express.Router({ mergeParams: true })` ensures that route parameters from the parent router (specifically `/:slug` in `/api/v1/products/:slug/reviews`) are accessible inside the child review router's `req.params`.

#### Q73: What is the role of `dotenv`?
**Viva-Ready Answer:** `dotenv` parses a `.env` configuration file on server startup and assigns key-value environment variables to `process.env`. This prevents sensitive secrets (database connection strings, cryptographic keys) from being committed to version control.

#### Q74: What is the difference between `res.send()` and `res.json()`?
**Viva-Ready Answer:** `res.send()` sends various HTTP response types (strings, buffers, HTML); `res.json()` explicitly serializes the passed object into a JSON string, sets `Content-Type: application/json; charset=utf-8`, and handles proper formatting.

#### Q75: What is the purpose of `res.status(code)`?
**Viva-Ready Answer:** It sets the HTTP response status code header (e.g. 200, 201, 400, 401, 404, 500) before sending the response body. It can be chained with `.json()`: `res.status(201).json({ ... })`.

#### Q76: What is Rate Limiting and why does Pro Nutrition use it?
**Viva-Ready Answer:** Rate limiting restricts the number of requests a client IP can make within a given time window. Pro Nutrition mounts `express-rate-limit` on sensitive auth routes (`/login`, `/register`, `/forgot-password`, `/verify-otp`) to prevent brute-force dictionary attacks and Denial of Service (DoS).

#### Q77: What is Helmet in Express?
**Viva-Ready Answer:** `helmet` is a security middleware that automatically sets essential HTTP response headers (CSP, X-Frame-Options, X-Content-Type-Options, HSTS) to protect the server against common web vulnerabilities.

#### Q78: What is `process.exit(1)` and when is it used?
**Viva-Ready Answer:** It immediately terminates the Node.js runtime process with an exit failure code (`1`). Used in `backend/config/db.js` when MongoDB fails to connect on startup, because running an API server without a database is unsafe.

#### Q79: What is the difference between `req.params` and `req.query`?
**Viva-Ready Answer:** `req.params` contains route path variables defined in the route pattern (e.g., `/:slug` -> `/products/whey-protein-chocolate`). `req.query` contains optional URL query parameters following the `?` character (e.g., `?category=protein&sort=price_asc`).

#### Q80: How does Node.js handle concurrency with a single thread?
**Viva-Ready Answer:** Node.js uses a single-threaded Event Loop for JavaScript execution, but offloads blocking I/O operations (file system, network sockets, crypto operations) to the C++ Libuv worker thread pool or OS kernel asynchronously, resuming JavaScript execution via callbacks/Promises once the operation completes.

---

### Section 6: MongoDB and Mongoose (Questions 81 – 95)

#### Q81: What is a MongoDB Collection and a Document?
**Viva-Ready Answer:** A **Document** is a single record in MongoDB formatted in BSON (analogous to a SQL row). A **Collection** is a grouped set of MongoDB documents (analogous to a SQL table), but without requiring identical column structures.

#### Q82: What is BSON?
**Viva-Ready Answer:** BSON stands for Binary JSON. It is the binary serialization format MongoDB uses to store documents on disk. It extends JSON by supporting additional data types such as `ObjectId`, `Date`, and raw binary buffers.

#### Q83: What is a MongoDB ObjectId?
**Viva-Ready Answer:** An ObjectId is a unique 12-byte (24-hex-character) identifier automatically assigned to document `_id` fields. It is composed of a 4-byte timestamp, 5-byte random value, and a 3-byte incrementing counter, ensuring global uniqueness without centralized coordination.

#### Q84: What is Mongoose and why use it over the native MongoDB driver?
**Viva-Ready Answer:** Mongoose is an Object Data Modeling (ODM) library for MongoDB. It provides strict schema validation, type casting, default values, pre/post middleware hooks, virtual properties, and document population that the raw driver lacks.

#### Q85: What is the difference between `find()`, `findOne()`, and `findById()`?
**Viva-Ready Answer:**
- `find()`: Returns a Mongoose Query cursor matching multiple documents (returns array).
- `findOne()`: Returns the first document that matches a filter, or `null`.
- `findById(id)`: Shorthand for `findOne({ _id: id })`.

#### Q86: What is a MongoDB Index and why is it important?
**Viva-Ready Answer:** An index is a special data structure (B-tree) that stores a small portion of the collection's data in an easily traversable form. Without indexes, MongoDB must perform an expensive full collection scan (`COLLSCAN`) through every document. Indexes allow MongoDB to locate documents in logarithmic time (`IXSCAN`).

#### Q87: What is a TTL (Time-To-Live) Index?
**Viva-Ready Answer:** A TTL index is a special single-field index that automatically deletes documents after a specified time interval.
*Project Usage:* Used on `RefreshToken` (`{ expiresAt: 1 }`), `RevokedToken`, and `PasswordResetOtp` to automatically purge expired security records without running cron jobs.

#### Q88: What is a Compound Index?
**Viva-Ready Answer:** An index composed of multiple fields.
*Project Usage:* In `Review.js`, `{ user: 1, product: 1 }` with `{ unique: true }` enforces at the database engine level that a customer can only review a given product once.

#### Q89: What is a Partial Filter Expression on an index?
**Viva-Ready Answer:** A partial index only indexes documents that meet a specified filter expression, saving memory and disk space.
*Project Usage:* In `OrderIdempotency.js`, `{ user: 1, status: 1 }` with `partialFilterExpression: { status: "in_progress" }` enforces that a user can have at most one checkout in-progress at a time!

#### Q90: What is the `$elemMatch` operator in MongoDB?
**Viva-Ready Answer:** `$elemMatch` limits query matching to documents containing an array field with at least one element that matches **all** specified query criteria. In `orderController.js`, it ensures variant stock decrement matches the exact same variant SKU with sufficient stock.

#### Q91: What is the positional `$` operator in MongoDB updates?
**Viva-Ready Answer:** In update operations, the positional `$` operator identifies the first element in an array that matched the query condition, allowing targeted subdocument updates (e.g., `$inc: { "variants.$.stock": -item.quantity }`).

#### Q92: What is Mongoose Document Population (`populate()`)?
**Viva-Ready Answer:** `populate()` automatically replaces specified `ObjectId` reference paths in a document with the actual document from the referenced collection (similar to an SQL JOIN). Used in `orderController.js` via `Cart.findOne().populate("items.product")`.

#### Q93: What is the difference between Document References and Embedded Documents?
**Viva-Ready Answer:**
- **References:** Storing an `ObjectId` pointing to a document in another collection. Used for normalized data (e.g. `cart.items.product -> Product`).
- **Embedded Documents:** Nesting raw subdocuments inside a parent document. Used for denormalized snapshots (e.g., `order.items` snapshots product prices and names at purchase time).

#### Q94: Why can't multi-document ACID transactions always run on standalone local MongoDB?
**Viva-Ready Answer:** Multi-document transactions in MongoDB require an active **Replica Set** with an operational oplog (operations log) to coordinate rollback. Standalone single MongoDB instances do not support transactions, which is why Pro Nutrition implements atomic single-document `$elemMatch` updates and compensating rollbacks!

#### Q95: What does `.lean()` do in Mongoose queries?
**Viva-Ready Answer:** By default, Mongoose returns heavy Mongoose Document instances with change-tracking and methods. Appending `.lean()` instructs Mongoose to skip document instantiation and return plain, lightweight JavaScript objects, reducing CPU and memory overhead for read-only queries.

---

### Section 7: REST APIs and Postman (Questions 96 – 105)

#### Q96: What makes an API endpoint "Idempotent"?
**Viva-Ready Answer:** An endpoint is idempotent if making multiple identical requests has the same effect on server state as making a single request. `GET`, `PUT`, and `DELETE` are idempotent; `POST` is made idempotent in Pro Nutrition via the `x-idempotency-key` header.

#### Q97: What is Postman and what is a Postman Collection?
**Viva-Ready Answer:** Postman is an API client and testing platform. A Collection is a structured, exportable JSON file containing organized API requests, headers, mock bodies, pre-request scripts, and test assertions.

#### Q98: How do you access response data in Postman test scripts?
**Viva-Ready Answer:** Using `pm.response.json()` to parse the response body, and `pm.response.to.have.status(code)` to assert status codes.

#### Q99: How do you set environment variables dynamically in Postman?
**Viva-Ready Answer:** Using `pm.environment.set("variableName", value);`. Used in Pro Nutrition to capture `csrfToken` and save `orderNumber`.

#### Q100: How does Postman handle cookies compared to a browser?
**Viva-Ready Answer:** Postman includes a native Cookie Jar. When a response contains a `Set-Cookie` header (like `pronutrition.access`), Postman captures and stores it, automatically appending it to future requests matching the domain and path, perfectly mimicking browser behavior.

#### Q101: What is the difference between 401 Unauthorized and 403 Forbidden?
**Viva-Ready Answer:**
- **401 Unauthorized:** The client is unauthenticated (missing or expired JWT). The client can authenticate and retry.
- **403 Forbidden:** The client is authenticated, but lacks permission to access the resource (e.g. viewing another customer's order, or submitting an invalid CSRF token).

#### Q102: What is the purpose of the `x-idempotency-key` header in Postman?
**Viva-Ready Answer:** It passes a unique UUID generated by the client (`{{$guid}}`). The server checks if this UUID has already been processed, preventing duplicate order placements if network timeouts cause Postman to retry.

#### Q103: What are Postman Pre-request Scripts?
**Viva-Ready Answer:** JavaScript executed prior to request dispatch. They are used to generate dynamic parameters, compute hashes, or refresh security tokens.

#### Q104: What is the Postman Collection Runner?
**Viva-Ready Answer:** An automated execution tool in Postman that runs every request in a collection sequentially, executing all test assertions and generating a pass/fail compliance report.

#### Q105: How do you verify API latency in Postman?
**Viva-Ready Answer:** By inspecting the response time badge (in milliseconds) and writing an assertion: `pm.expect(pm.response.responseTime).to.be.below(500);`.

---

### Section 8: JWT, Cookies and Web Security (Questions 106 – 115)

#### Q106: What is a JSON Web Token (JWT)?
**Viva-Ready Answer:** A JWT is a compact, URL-safe standard (RFC 7519) for representing claims securely between two parties. It consists of a Header (algorithm), Payload (claims), and Signature.

#### Q107: What is the difference between a Signed JWT (JWS) and an Encrypted JWT (JWE)?
**Viva-Ready Answer:** A Signed JWT (used in Pro Nutrition) signs the payload cryptographically so that any tampering can be detected, but the payload itself is visible to anyone who decodes the Base64 string. An Encrypted JWT encrypts the payload so that only the holder of the decryption key can read the claims.

#### Q108: Why does Pro Nutrition use the `jose` library instead of `jsonwebtoken`?
**Viva-Ready Answer:** `jose` is a modern, zero-dependency, universal cryptographic library adhering strictly to W3C Web Cryptography standards and modern Node.js runtimes. `jsonwebtoken` is older and lacks native Web Crypto integration.

#### Q109: What is the purpose of an Access Token vs a Refresh Token?
**Viva-Ready Answer:** Access tokens are short-lived (15 min) to minimize the damage window if intercepted. Refresh tokens are longer-lived (7 days), stored securely in the database, and used exclusively to obtain fresh access tokens without requiring the user to re-enter credentials.

#### Q110: What is Refresh Token Rotation and Reuse Detection?
**Viva-Ready Answer:** Whenever a refresh token is used, it is invalidated and replaced by a fresh token in the same token family. If an attacker replays an already-used refresh token, the server detects token theft, immediately revokes the **entire token family**, and invalidates all access tokens by bumping `tokenVersion`.

#### Q111: What is the 15-second Refresh Token Grace Window in Pro Nutrition?
**Viva-Ready Answer:** In high-concurrency scenarios, multiple React components or tabs might request a refresh at the exact same second. If token A was just rotated into token B, a second request using A from the **same client** within 15 seconds is rejected cleanly without destroying the session family. Replays from different clients or after 15 seconds trigger instant theft revocation.

#### Q112: Why are JWTs stored in `HttpOnly` cookies instead of `localStorage`?
**Viva-Ready Answer:** `localStorage` is vulnerable to **Cross-Site Scripting (XSS)** attacks: any malicious third-party script can execute `localStorage.getItem()` and steal tokens. `HttpOnly` cookies are inaccessible to JavaScript, providing total immunity against client-side script theft.

#### Q113: What is Cross-Site Request Forgery (CSRF) and how does Pro Nutrition prevent it?
**Viva-Ready Answer:** CSRF tricks an authenticated user's browser into sending unwanted requests to a server. Pro Nutrition prevents CSRF using HMAC-SHA256 double-submit cookies: the server requires an `XSRF-TOKEN` cookie matching an `x-csrf-token` header, which malicious third-party sites cannot forge due to the Same-Origin Policy.

#### Q114: What is Argon2id?
**Viva-Ready Answer:** Argon2id is the state-of-the-art password hashing algorithm. It is memory-hard, making it extremely expensive to attack with GPUs or ASICs, and combines data-dependent and data-independent memory access to defend against side-channel cache attacks.

#### Q115: How does Pro Nutrition invalidate a JWT upon single-device logout?
**Viva-Ready Answer:** The server extracts the token's unique identifier (`jti`) from the payload and stores it in the `RevokedToken` MongoDB collection with a TTL index matching token expiry. The `requireAuth` middleware checks this collection and rejects revoked JTIs.

---

### Section 9: Pro Nutrition Project-Specific Questions (Questions 116 – 130)

#### Q116: What is the official brand name of this application?
**Viva-Ready Answer:** **Pro Nutrition** (Premium sports nutrition and athletic supplement e-commerce).

#### Q117: Which 8 products constitute the catalog?
**Viva-Ready Answer:**
1. Pro Whey Protein (Chocolate Smooth)
2. Pro Whey Protein (French Vanilla)
3. 100% Whey Isolate (Salted Caramel)
4. Pure Micronized Creatine (Unflavoured)
5. Pro Ignition Pre-Workout (Wild Berry Blast)
6. Hyperbolic Mass Gainer (Chocolate Fudge)
7. Organic Plant Protein (Dark Cocoa)
8. Daily Sports Multivitamin (30 Servings)

#### Q118: How does Pro Nutrition prevent overselling when two users purchase the final item?
**Viva-Ready Answer:** In `backend/controllers/orderController.js`, stock is decremented using an atomic `Product.findOneAndUpdate` query with `$elemMatch` requiring `{ stock: { $gte: item.quantity } }`. The MongoDB engine guarantees that only one concurrent operation succeeds; the second receives `null` and a friendly out-of-stock notification is returned.

#### Q119: What is the Order Idempotency mechanism in Pro Nutrition?
**Viva-Ready Answer:** The frontend generates a UUID v4 idempotency key passed via the `x-idempotency-key` header. The server acquires an in-progress lease in the `OrderIdempotency` collection. If network retries resubmit the same key with identical payload, the server returns the existing order receipt without re-decrementing stock or re-billing.

#### Q120: What is the difference between `cartItems` for a guest vs an authenticated customer?
**Viva-Ready Answer:** Guest cart items are persisted locally in `localStorage.getItem('apro_cart')`. Authenticated cart items are persisted in MongoDB under the `Cart` model. Upon login, `mergeCart()` synchronizes guest items into the database.

#### Q121: How does Pro Nutrition calculate shipping fees?
**Viva-Ready Answer:** If order subtotal is $\ge ₹1,999$, shipping is free (`₹0`). Otherwise, standard shipping of `₹99` is added.

#### Q122: How is verified buyer status calculated for product reviews?
**Viva-Ready Answer:** In `reviewController.js`, when a customer posts a review, the server queries the `Order` collection to check if the user has an order containing that product in status `placed`, `processing`, `shipped`, or `delivered`. If found, `verifiedPurchase` is set to `true`.

#### Q123: What happens to verified review status if an order is cancelled?
**Viva-Ready Answer:** In `orderController.js` lines 731–760, when an order is cancelled, the server checks if the user has any *other* qualifying orders for the item. If none remain, `verifiedPurchase` is automatically revoked (`false`).

#### Q124: Why does `Product.js` declare a virtual property for `id`?
**Viva-Ready Answer:** In `backend/models/Product.js`, `productSchema.virtual("id").get(function() { return this.slug; })`. Frontend components look for `product.id` for navigation and keys; this virtual property maps `product.id` directly to `product.slug` without duplicating database storage.

#### Q125: How does theme switching work between light and dark modes?
**Viva-Ready Answer:** In `src/App.jsx`, theme state (`'light'` or `'dark'`) is saved to `localStorage.getItem('apro_theme')` and applied as an attribute on `document.documentElement.setAttribute('data-theme', theme)`. `src/App.css` defines color tokens under `[data-theme="dark"]`, switching palettes with zero delay.

#### Q126: Where are the photographic product assets stored?
**Viva-Ready Answer:** In the `public/images/products/` directory in both modern `.webp` and standard `.jpg` formats.

#### Q127: What is the fallback if a product photography asset fails to load?
**Viva-Ready Answer:** In `src/components/ProductImage.jsx`, if the image encounters an error (`onError`), it sets `imageError: true` and gracefully falls back to rendering `<ProductVisual />`, which renders an algorithmic SVG packaging tub/bottle with the product's custom theme colors.

#### Q128: How does Pro Nutrition protect against duplicate review submissions?
**Viva-Ready Answer:** The `Review` Mongoose schema defines a compound unique index on `{ user: 1, product: 1 }`, guaranteeing that a customer can only have one active review per product. Subsequent attempts update the existing review via `PATCH`.

#### Q129: What is the purpose of `backend/scripts/testJwtAuth.js`?
**Viva-Ready Answer:** It is an automated security test suite comprising over 700 assertions that verifies access token expiration, refresh token rotation, token-family theft detection, JTI blacklists, and grace window concurrency.

#### Q130: What are the main real-world limitations of this project?
**Viva-Ready Answer:**
1. **Single MongoDB Instance:** Multi-document transactions require a replica set.
2. **In-Memory Rate Limiting:** The rate limiter uses memory stores rather than Redis, so counters do not synchronize across distributed cluster nodes.
3. **Local Email Transport:** In development, password reset OTP emails are logged to the terminal rather than dispatched via a production SMTP relay (like SendGrid or AWS SES).

Turn to [10_CODE_WALKTHROUGH.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/10_CODE_WALKTHROUGH.md) to practice line-by-line explanations for 30 critical real source code snippets.
