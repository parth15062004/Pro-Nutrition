# Pro Nutrition — Manual API Testing with Postman
## 07. Environment Setup, Cookie Handling, CSRF Synchronization & Automated Assertions

---

### 1. Postman Fundamentals for the Technical Viva

**Postman** is the software industry standard platform for building, designing, testing, and debugging RESTful APIs. During your practical viva, examiners frequently ask students to demonstrate that their backend endpoints work independently of the React frontend.

#### Key Postman Concepts:
- **Workspace:** An isolated workspace where requests, collections, and environments reside.
- **Collection:** A structured folder hierarchy grouping related API requests (e.g., Auth, Products, Cart, Orders).
- **Environment:** A set of key-value variables (such as `baseUrl`, `csrfToken`, `orderNumber`) that dynamically decouple requests from hardcoded URLs.
- **Pre-request Script:** JavaScript executed *before* the HTTP request is sent (used to generate timestamps, UUIDs, or fetch CSRF tokens).
- **Tests Script:** JavaScript executed *after* the HTTP response is received (used to validate status codes, assert JSON schemas, and extract response values into environment variables).
- **Cookie Jar (Cookie Manager):** Postman’s internal browser-like cookie storage that captures `Set-Cookie` response headers and automatically attaches them to subsequent requests matching domain and path rules.

---

### 2. Local Environment Setup & Execution Commands

Before opening Postman, ensure the local Pro Nutrition servers are running. Open Windows PowerShell and run the verified project commands:

#### Terminal 1 — Start MongoDB (If running as a Windows Service, verify status):
```powershell
Get-Service -Name MongoDB
```
*(If stopped, start it with `Start-Service MongoDB` or run `mongod` in a standalone terminal).*

#### Terminal 2 — Start Express 5 Backend (Port 5000):
```powershell
cd d:\Projects\WT\Class_React\a-pro-nutrition\backend
npm run dev
```
*Expected Terminal Output:*
```
Server is running on http://localhost:5000
MongoDB Connected: 127.0.0.1
```

#### Terminal 3 — Start Vite React Frontend (Port 5173):
```powershell
cd d:\Projects\WT\Class_React\a-pro-nutrition
npm run dev
```
*Expected Terminal Output:*
```
VITE v8.2.2  ready in 220 ms
➜  Local:   http://localhost:5173/
```

---

### 3. Setting Up the Postman Environment

1. Open Postman.
2. In the top-right corner, click **Environments** -> **Create Environment**.
3. Name the environment: `ProNutrition Local`.
4. Add the following initial variables:

| Variable Name | Initial Value | Current Value | Scope |
| :--- | :--- | :--- | :--- |
| `baseUrl` | `http://localhost:5000/api/v1` | `http://localhost:5000/api/v1` | Global API prefix |
| `csrfToken` | *(leave empty)* | *(populated via script)* | Current CSRF token |
| `testEmail` | `viva.test@pronutrition.com` | `viva.test@pronutrition.com` | Isolated test account |
| `testPassword`| `VivaSecure#2026` | `VivaSecure#2026` | Test password |
| `lastOrderNum`| *(leave empty)* | *(populated after order)* | Order number |

5. Select `ProNutrition Local` in the active environment dropdown.

---

### 4. Step-by-Step API Demonstrations with Postman

#### 4.1 Demonstration 1: Public Product Catalog (`GET /products`)

- **Method:** `GET`
- **URL:** `{{baseUrl}}/products`
- **Headers:** None required.
- **Tests Tab (Paste these Postman assertion scripts):**
```javascript
pm.test("Status code is 200 OK", function () {
    pm.response.to.have.status(200);
});

pm.test("Response contains active products array", function () {
    const json = pm.response.json();
    pm.expect(json.success).to.be.true;
    pm.expect(json.products).to.be.an("array");
    pm.expect(json.products.length).to.be.at.least(8);
});

pm.test("First product has required e-commerce attributes", function () {
    const p = pm.response.json().products[0];
    pm.expect(p).to.have.property("name");
    pm.expect(p).to.have.property("slug");
    pm.expect(p).to.have.property("price");
    pm.expect(p).to.have.property("stock");
    pm.expect(p.stock).to.be.a("number").at.least(0);
    pm.expect(p.variants).to.be.an("array");
});

pm.test("Response time is acceptable (< 500ms)", function () {
    pm.expect(pm.response.responseTime).to.be.below(500);
});
```

---

#### 4.2 Demonstration 2: CSRF Token Initialization & Extraction

Because Pro Nutrition enforces HMAC-SHA256 double-submit CSRF protection on state-changing endpoints, you must capture the CSRF token before performing mutations.

- **Method:** `GET`
- **URL:** `{{baseUrl}}/auth/csrf-token`
- **Tests Tab:**
```javascript
pm.test("Status is 200 and CSRF token returned", function () {
    pm.response.to.have.status(200);
    const json = pm.response.json();
    pm.expect(json.success).to.be.true;
    pm.expect(json.csrfToken).to.be.a("string");
    
    // Automatically save token to Postman environment:
    pm.environment.set("csrfToken", json.csrfToken);
});

pm.test("XSRF-TOKEN cookie was set by server", function () {
    pm.expect(pm.cookies.has("XSRF-TOKEN")).to.be.true;
});
```

---

#### 4.3 Demonstration 3: Customer Login & Cookie Inspection

- **Method:** `POST`
- **URL:** `{{baseUrl}}/auth/login`
- **Headers:**
  - `Content-Type`: `application/json`
- **Body (raw JSON):**
```json
{
  "email": "{{testEmail}}",
  "password": "{{testPassword}}"
}
```
*(If the user is not yet registered, first send `POST {{baseUrl}}/auth/register` with `{ "name": "Viva Student", "email": "{{testEmail}}", "password": "{{testPassword}}" }`).*

- **Tests Tab:**
```javascript
pm.test("Login successful with 200 OK", function () {
    pm.response.to.have.status(200);
    const json = pm.response.json();
    pm.expect(json.success).to.be.true;
    pm.expect(json.user.email).to.eql(pm.environment.get("testEmail"));
    
    // Update CSRF token with user-bound token
    if (json.csrfToken) {
        pm.environment.set("csrfToken", json.csrfToken);
    }
});

pm.test("Authentication cookies issued to Cookie Jar", function () {
    pm.expect(pm.cookies.has("pronutrition.access")).to.be.true;
    pm.expect(pm.cookies.has("pronutrition.refresh")).to.be.true;
});
```

#### How to Inspect Cookies in Postman:
1. Beneath the **Send** button, click the small link labeled **Cookies**.
2. Expand the `localhost` domain.
3. You will observe:
   - `pronutrition.access`: HttpOnly, 15m lifetime.
   - `pronutrition.refresh`: HttpOnly, scoped to `/api/v1/auth`, 7d lifetime.
   - `XSRF-TOKEN`: Client-readable cookie.
4. **Crucial Viva Explanation:** *"In Pro Nutrition, we do not manually copy Bearer tokens into the Authorization header. Because our backend uses HttpOnly cookies, Postman's native Cookie Jar automatically stores and attaches credentials on every subsequent request just like a web browser!"*

---

#### 4.4 Demonstration 4: Authenticated Profile (`GET /auth/me`)

- **Method:** `GET`
- **URL:** `{{baseUrl}}/auth/me`
- **Headers:** None (cookies are automatically attached by Postman).
- **Tests Tab:**
```javascript
pm.test("Protected profile retrieved successfully", function () {
    pm.response.to.have.status(200);
    const json = pm.response.json();
    pm.expect(json.success).to.be.true;
    pm.expect(json.user).to.have.property("_id");
    pm.expect(json.user).to.not.have.property("passwordHash");
});
```

---

#### 4.5 Demonstration 5: Demonstrating CSRF Security Rejection

To prove to the examiner that CSRF protection is active:
1. Create a `POST` request to `{{baseUrl}}/user/addresses`.
2. Body: `{ "name": "Hacker", "phone": "9999999999", "street": "Evil St", "city": "Mumbai", "state": "MH", "pincode": "400001" }`.
3. Set header: `x-csrf-token: INVALID_FORGED_TOKEN`.
4. Click **Send**.
5. **Expected Result:** `403 Forbidden` with:
```json
{
  "success": false,
  "code": "CSRF_SIGNATURE_INVALID",
  "message": "Invalid CSRF token signature. Request rejected."
}
```
*Examiner Talking Point:* *"Even though the attacker's browser automatically sends the user's `pronutrition.access` authentication cookie, the attacker cannot forge a valid HMAC-SHA256 signature without knowing our server's internal `CSRF_SECRET`!"*

---

#### 4.6 Demonstration 6: Full CRUD on Saved Delivery Addresses

##### 1. Create (POST):
- **Method:** `POST`
- **URL:** `{{baseUrl}}/user/addresses`
- **Headers:**
  - `Content-Type`: `application/json`
  - `x-csrf-token`: `{{csrfToken}}`
- **Body:**
```json
{
  "name": "Viva Examinee",
  "phone": "9876543210",
  "street": "123 Academic Campus Way",
  "city": "Bengaluru",
  "state": "Karnataka",
  "pincode": "560001",
  "isDefault": true
}
```
- **Tests:** Status is `201 Created`. Extract the new address `_id`:
```javascript
const addrs = pm.response.json().addresses;
const created = addrs[addrs.length - 1];
pm.environment.set("tempAddressId", created._id);
```

##### 2. Read (GET):
- **Method:** `GET`
- **URL:** `{{baseUrl}}/user/addresses`
- **Status:** `200 OK`. Returns array of saved addresses.

##### 3. Update (PATCH):
- **Method:** `PATCH`
- **URL:** `{{baseUrl}}/user/addresses/{{tempAddressId}}`
- **Headers:** `x-csrf-token: {{csrfToken}}`
- **Body:** `{ "street": "123 Academic Campus Way, Block B" }`
- **Status:** `200 OK`.

##### 4. Delete (DELETE):
- **Method:** `DELETE`
- **URL:** `{{baseUrl}}/user/addresses/{{tempAddressId}}`
- **Headers:** `x-csrf-token: {{csrfToken}}`
- **Status:** `200 OK`. Address removed.

---

#### 4.7 Demonstration 7: Cash on Delivery Checkout & Idempotency

- **Method:** `POST`
- **URL:** `{{baseUrl}}/orders`
- **Headers:**
  - `Content-Type`: `application/json`
  - `x-csrf-token`: `{{csrfToken}}`
  - `x-idempotency-key`: `{{$guid}}` *(Dynamic UUID generated by Postman)*
- **Body:**
```json
{
  "shippingAddress": {
    "name": "Viva Examinee",
    "phone": "9876543210",
    "street": "45 Science Park",
    "city": "Bengaluru",
    "state": "Karnataka",
    "pincode": "560001"
  }
}
```

##### Postman Assertion Script:
```javascript
pm.test("Order created or replayed successfully", function () {
    pm.expect([200, 201]).to.include(pm.response.code);
    const json = pm.response.json();
    pm.expect(json.success).to.be.true;
    pm.expect(json.order.orderNumber).to.match(/^PRONUT-\d{8}-[A-F0-9]{6}$/);
    pm.environment.set("lastOrderNum", json.order.orderNumber);
});
```

##### Testing Idempotent Replay in Postman:
1. Replace `x-idempotency-key: {{$guid}}` with a static string like `viva-test-key-999`.
2. Click **Send** -> Status `201 Created` with a new order number.
3. Click **Send** a second time with the identical key and payload.
4. **Expected Result:** Status `200 OK` with `"isIdempotentReplay": true` returning the exact same order! Inventory is NOT decremented twice!

---

### 5. Collecting Examination Evidence

When presenting your project, examiners appreciate concrete visual evidence:
1. **Response Time & Size:** Point out the latency (e.g. `45 ms`) and payload size (e.g. `1.2 KB`) in Postman's top status bar.
2. **Postman Collection Runner:** Run the entire test folder in one click using **Collection Runner** to show 100% passing green checkmarks.
3. **Compare with DevTools:** Open Chrome DevTools Network Tab side-by-side with Postman to show that the exact same headers, cookies, and JSON payloads flow between the React browser interface and the Express API.

Turn to [08_FEATURE_FLOW_DIAGRAMS.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/08_FEATURE_FLOW_DIAGRAMS.md) for 27 end-to-end component-to-database feature traces.
