# Pro Nutrition — MongoDB & Mongoose 9 Data Layer
## 04. Schemas, Atomic Concurrency, Inventory Management & Compass Guide

---

### 1. MongoDB & Mongoose Concepts Explained

#### What is MongoDB and Why Does Pro Nutrition Use It?
MongoDB is a document-oriented NoSQL database that stores data in flexible, JSON-like binary representations called **BSON** (Binary JSON). 

Pro Nutrition uses MongoDB because:
1. **Rich Embedded Hierarchies:** E-commerce products have multi-flavor variants, nutrition facts, visual themes, and tags that map naturally into nested documents without requiring 5 separate joined SQL tables.
2. **Atomic In-Place Modifications:** MongoDB supports atomic operations on subdocument arrays (`$elemMatch`, `$inc`, positional operator `$`), which enables bulletproof concurrent inventory reservation without external locking services.
3. **High Developer Ergonomics:** JavaScript objects on the React frontend map seamlessly to JSON REST payloads and BSON documents in the database.

---

#### SQL vs NoSQL: Practical Viva Comparison

| Concept | Relational Databases (SQL / MySQL / PostgreSQL) | Document Databases (NoSQL / MongoDB) | How It Appears in Pro Nutrition |
| :--- | :--- | :--- | :--- |
| **Data Structure** | Rigid tabular schemas (rows & columns) | Flexible BSON document collections | Schemas defined via Mongoose in `backend/models/` |
| **Relationships** | Foreign Keys & JOIN queries | Document References (`ObjectId`) & Embedded Subdocuments | Live refs for `Cart` / `Wishlist`; embedded snapshots for `Order` |
| **Schema Changes** | Requires schema migrations (`ALTER TABLE`) | Dynamic / Polymorphic schema evolution | Handled smoothly at the application layer via Mongoose |
| **Multi-Item Atomicity** | ACID transactions across arbitrary tables | Native document-level atomicity; multi-document transactions require replica set | Document-level atomic updates (`$inc`, `$set`) used throughout |

---

#### Mongoose: Schema vs Model
- **Schema:** The blueprint that defines the structure, data types, validation rules, default values, instance methods, and indexes for a document collection.
- **Model:** A compiled constructor compiled from a Schema that provides the direct programming interface for querying and mutating the underlying MongoDB collection (e.g. `User.findOne()`, `Product.create()`).

---

### 2. Exhaustive Audit of All 11 Mongoose Models

#### 2.1 `User` Model (`backend/models/User.js` -> `users` collection)
- **Primary Responsibility:** Customer identities, credentials, role-based authorization, and address books.
- **Fields & Types:**
  - `name`: String, required, trimmed.
  - `email`: String, required, unique, lowercase, regex match `/^\S+@\S+\.\S+$/`.
  - `passwordHash`: String, required (Argon2id digest).
  - `mobile`: String, trimmed.
  - `address`: Embedded subdocument `addressSchema` (`street`, `city`, `state`, `pincode`).
  - `addresses`: Array of embedded `savedAddressSchema` subdocuments (`name`, `phone`, `street`, `city`, `state`, `pincode`, `country`, `isDefault`, `timestamps`).
  - `role`: String, enum: `["customer", "admin"]`, default: `"customer"`.
  - `tokenVersion`: Number, default: `0`. (Bumping this integer revokes active JWT access tokens across all devices!).
- **Instance Method:** `userSchema.methods.toSafeObject()` returns a sanitized user representation omitting `passwordHash` and internal security fields.

---

#### 2.2 `Product` Model (`backend/models/Product.js` -> `products` collection)
- **Primary Responsibility:** Authoritative catalog products, variants, pricing, and live inventory.
- **Key Schemas & Fields:**
  - `sku`: String, required, unique, uppercase, indexed.
  - `slug`: String, required, unique, lowercase, indexed (e.g., `"whey-protein-chocolate"`).
  - `name`: String, required.
  - `category`: String, required, enum: `["protein", "creatine", "performance", "mass-gainer", "plant-protein", "vitamins"]`.
  - `categoryLabel`: String, required.
  - `price`: Number, required, min: 0.
  - `oldPrice`: Number, min: 0.
  - `stock`: Number, default: 50, min: 0. Total aggregate available inventory.
  - `isActive`: Boolean, default: true, indexed.
  - `bestseller`: Boolean, default: false, indexed.
  - `rating`: Number, default: 0, min: 0, max: 5.
  - `reviewsCount`: Number, default: 0.
  - `visual`: Embedded `productVisualSchema` (`type`, `title`, `subtitle`, `flavor`, `accent`, `theme`).
  - `variants`: Array of embedded `productVariantSchema`:
    - `sku`: String, required, uppercase (e.g. `"WHEY-CHOC-1KG"`).
    - `flavor`: String, required.
    - `size`: String, default: `"Standard"`.
    - `price`: Number, required, min: 0.
    - `stock`: Number, default: 50, min: 0. Individual variant inventory.
  - `nutritionFacts`: Embedded `nutritionFactsSchema` (`servingSize`, `protein`, `bcaa`, `calories`, etc.).
  - `images`: Array of Strings (WebP / JPEG paths).
- **Virtual Property:** `productSchema.virtual("id").get(function() { return this.slug; })` ensures React components referencing `product.id` receive the unique product slug.

---

#### 2.3 `Cart` Model (`backend/models/Cart.js` -> `carts` collection)
- **Primary Responsibility:** Persistent shopping cart for authenticated users.
- **Fields:**
  - `user`: ObjectId, ref: `"User"`, required, unique, indexed (One cart per user).
  - `items`: Array of embedded subdocuments:
    - `product`: ObjectId, ref: `"Product"`, required.
    - `variantSku`: String, required, uppercase.
    - `quantity`: Number, required, min: 1, integer.
  - `appliedMergeIds`: Array of Strings (Tracks already-processed merge UUIDs to prevent double-merges).

---

#### 2.4 `CartMerge` Model (`backend/models/CartMerge.js` -> `cart_merges` collection)
- **Primary Responsibility:** Concurrency serialization and deduplication during guest-to-account cart merging.
- **Fields & Indexes:**
  - `user`: ObjectId, ref: `"User"`, required.
  - `mergeId`: String, required.
  - `status`: String, enum: `["in_progress", "completed"]`, default: `"in_progress"`.
  - `fencingToken`: String (UUID preventing split-brain execution).
- **Special Indexes:**
  - Compound unique: `{ user: 1, mergeId: 1 }` (Merge ID can only be applied once per account).
  - Partial unique: `{ user: 1, status: 1 }` with `partialFilterExpression: { status: "in_progress" }` (Guarantees at most ONE merge can be in flight concurrently per user!).

---

#### 2.5 `Wishlist` Model (`backend/models/Wishlist.js` -> `wishlists` collection)
- **Fields:**
  - `user`: ObjectId, ref: `"User"`, required, unique, indexed.
  - `products`: Array of ObjectIds, ref: `"Product"`.

---

#### 2.6 `Order` Model (`backend/models/Order.js` -> `orders` collection)
- **Primary Responsibility:** Immutable purchase history and fulfillment tracking.
- **Fields:**
  - `user`: ObjectId, ref: `"User"`, required, indexed.
  - `orderNumber`: String, required, unique, uppercase, indexed (e.g., `PRONUT-20261118-8A3F12`).
  - `items`: Array of embedded `orderItemSchema` snapshots (`product`, `productSlug`, `name`, `variantSku`, `flavor`, `size`, `price`, `quantity`, `lineTotal`, `visual`, `thumbnail`).
  - `shippingAddress`: Embedded `shippingAddressSchema` snapshot.
  - `currency`: String, default: `"INR"`, immutable.
  - `subtotal`, `shippingFee`, `tax`, `total`: Numbers, required.
  - `paymentMethod`: String, enum: `["COD"]`, default: `"COD"`.
  - `paymentStatus`: String, enum: `["unpaid", "paid"]`, default: `"unpaid"`.
  - `status`: String, enum: `["placed", "processing", "shipped", "delivered", "cancelled"]`, default: `"placed"`, indexed.
  - `idempotencyKey`: String, required, indexed.
  - `payloadHash`: String, required (Deterministic SHA-256 fingerprint).
- **Compound Unique Index:** `{ user: 1, idempotencyKey: 1 }` guarantees duplicate requests cannot generate duplicate orders.

---

#### 2.7 `OrderIdempotency` Model (`backend/models/OrderIdempotency.js` -> `order_idempotencies` collection)
- **Fields:**
  - `user`: ObjectId, ref: `"User"`, required.
  - `idempotencyKey`: String, required.
  - `payloadHash`: String, required.
  - `status`: String, enum: `["in_progress", "completed", "failed"]`, default: `"in_progress"`.
  - `order`: ObjectId, ref: `"Order"`.
  - `fencingToken`: String, required.
  - `expiresAt`: Date, default: 24 hours from creation.
- **TTL Index:** `{ expiresAt: 1 }, { expireAfterSeconds: 0 }` automatically deletes records after 24 hours.
- **Partial Unique Index:** `{ user: 1, status: 1 }` with `partialFilterExpression: { status: "in_progress" }` serializes checkout requests.

---

#### 2.8 `Review` Model (`backend/models/Review.js` -> `reviews` collection)
- **Fields:**
  - `user`: ObjectId, ref: `"User"`, required.
  - `product`: ObjectId, ref: `"Product"`, required.
  - `productSlug`: String, required, lowercase.
  - `rating`: Number, required, integer between 1 and 5.
  - `title`: String, maxlength: 120.
  - `comment`: String, required, length between 5 and 2000 chars.
  - `verifiedPurchase`: Boolean, default: false.
- **Compound Unique Index:** `{ user: 1, product: 1 }` enforces exactly **one review per customer per product**.

---

#### 2.9 `RefreshToken` Model (`backend/models/RefreshToken.js` -> `refresh_tokens` collection)
- **Fields:**
  - `user`: ObjectId, ref: `"User"`, required, indexed.
  - `tokenHash`: String, required, unique, indexed (SHA-256 hash; raw tokens are never stored!).
  - `tokenFamily`: String, required, indexed (UUID linking rotated tokens).
  - `expiresAt`: Date, required.
  - `revoked`: Boolean, default: false.
  - `revokedAt`: Date.
  - `revocationReason`: String (`"rotated"`, `"logout"`, `"logout_all"`, `"reuse_detected"`).
  - `replacedByTokenHash`: String.
  - `ipAddress`: String.
  - `userAgent`: String.
- **TTL Index:** `{ expiresAt: 1 }, { expireAfterSeconds: 0 }` automatically purges expired tokens.

---

#### 2.10 `RevokedToken` Model (`backend/models/RevokedToken.js` -> `revoked_tokens` collection)
- **Fields:**
  - `jti`: String, required, unique, indexed (JWT Unique Identifier of revoked access token).
  - `expiresAt`: Date, required.
  - `reason`: String, default: `"logout"`.
- **TTL Index:** `{ expiresAt: 1 }, { expireAfterSeconds: 0 }` purges JTIs once the 15-minute access token naturally expires.

---

#### 2.11 `PasswordResetOtp` Model (`backend/models/PasswordResetOtp.js` -> `password_reset_otps` collection)
- **Fields:**
  - `user`: ObjectId, ref: `"User"`, required, indexed.
  - `otpHash`: String, required (Argon2id hash of 6-digit code).
  - `expiresAt`: Date, required, with TTL index `{ expires: 0 }` (10-minute auto-deletion).
  - `attempts`: Number, default: 0 (locked after 5 failed attempts).
  - `used`: Boolean, default: false.
  - `usedAt`: Date.

---

### 3. Entity-Relationship (ER) Architecture

The diagram below maps all entity relationships across Pro Nutrition, highlighting the crucial architectural distinction between **live foreign references** (which query current catalog state) and **immutable embedded snapshots** (which preserve historical purchase state even if catalog prices or descriptions change later).

```mermaid
erDiagram
    User ||--o{ Order : places
    User ||--o| Cart : owns
    User ||--o| Wishlist : owns
    User ||--o{ Review : writes
    User ||--o{ RefreshToken : authenticates
    User ||--o{ OrderIdempotency : locks
    
    Product ||--o{ Review : receives
    Product ||--o{ CartItem : referenced_in
    Product ||--o{ WishlistItem : referenced_in
    
    Order ||--|{ OrderItem : contains_snapshot
    Order ||--o| OrderIdempotency : completes

    User {
        ObjectId _id PK
        string email UK
        string passwordHash
        int tokenVersion
        array addresses
    }

    Product {
        ObjectId _id PK
        string sku UK
        string slug UK
        string name
        number price
        int stock
        array variants
    }

    Cart {
        ObjectId _id PK
        ObjectId user FK
        array items
    }

    Order {
        ObjectId _id PK
        ObjectId user FK
        string orderNumber UK
        string idempotencyKey
        number total
        string status
        array items
    }

    OrderItem {
        ObjectId product FK
        string variantSku
        string name
        number price
        int quantity
    }

    Review {
        ObjectId _id PK
        ObjectId user FK
        ObjectId product FK
        int rating
        string comment
        boolean verifiedPurchase
    }

    RefreshToken {
        ObjectId _id PK
        ObjectId user FK
        string tokenHash UK
        string tokenFamily
        date expiresAt
        boolean revoked
    }

    OrderIdempotency {
        ObjectId _id PK
        ObjectId user FK
        string idempotencyKey
        string payloadHash
        string status
    }
```

---

### 4. Product Inventory Case Study: `$elemMatch` & Positional Operator

#### The Problem: Why Separate Array Conditions Fail
Suppose a product document has two variants in its `variants` array:
- Variant 1: SKU `"WHEY-CHOC"`, Stock: `0`.
- Variant 2: SKU `"WHEY-VAN"`, Stock: `10`.

A naive, incorrect MongoDB query would look like this:
```javascript
// DANGEROUS / BUGGY QUERY:
Product.findOneAndUpdate(
  {
    _id: productId,
    "variants.sku": "WHEY-CHOC",
    "variants.stock": { $gte: 1 }
  },
  { $inc: { "variants.$.stock": -1 } }
);
```
**Why this causes data corruption:**
In MongoDB, checking `"variants.sku"` and `"variants.stock"` separately matches if **any** element has SKU `"WHEY-CHOC"` and **any** element has stock `>= 1`! The document matches because Variant 2 has stock! The positional operator `$` then points to the first matching element (`Variant 1`), decrementing its stock from `0` to `-1`, causing **inventory overselling**!

#### The Solution: Atomic `$elemMatch` in Pro Nutrition
`backend/controllers/orderController.js` (lines 397–416) uses `$elemMatch`:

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

#### How It Works:
1. `$elemMatch` forces MongoDB to evaluate both `sku` AND `stock: { $gte: item.quantity }` on the **exact same array element**.
2. If that specific variant does not have enough stock, the query matches 0 documents and returns `null`.
3. The positional operator `variants.$.stock` targets that precise verified array element.
4. Total aggregate `stock` and variant-level `variants.$.stock` are decremented in a single atomic database operation.

#### Restoring Inventory on Order Cancellation:
When an order is cancelled (`backend/controllers/orderController.js`, lines 712–725), inventory is restored using the symmetric atomic query:
```javascript
await Product.updateOne(
  {
    _id: item.product,
    variants: { $elemMatch: { sku: item.variantSku } }
  },
  {
    $inc: {
      stock: item.quantity,
      "variants.$.stock": item.quantity
    }
  }
);
```

---

### 5. MongoDB Compass Practical Inspection Guide

During your viva, opening MongoDB Compass and demonstrating live data is the ultimate proof of mastery.

#### Step 1: Connect to Compass
1. Open MongoDB Compass.
2. In the connection dialog, enter: `mongodb://localhost:27017`
3. Click **Connect**.

#### Step 2: Navigate to `pronutrition` Database
In the left sidebar, click on `pronutrition`. You will see all 11 collections: `users`, `products`, `orders`, `reviews`, `refresh_tokens`, etc.

#### Step 3: Safe Read-Only Queries for Viva Demonstration

##### Query A: Inspect Product Catalog & Embedded Variants
- Click collection: `products`
- In the Filter bar, enter:
  ```json
  { "category": "protein" }
  ```
- Click **Find**.
- Expand a product document. Show the examiner the embedded `variants` array and the `visual` packaging object.
- Show that `stock` is an integer matching the sum or minimum of variant stocks.

##### Query B: Find Product by Slug
- Filter:
  ```json
  { "slug": "whey-protein-chocolate" }
  ```
- Point out the unique index on `slug`.

##### Query C: Inspect Customer Orders
- Click collection: `orders`
- Filter:
  ```json
  { "paymentMethod": "COD" }
  ```
- Expand an order. Point out the embedded `items` array: show that it stores historical snapshot data (`price`, `flavor`, `lineTotal`) so changes to current product pricing never alter completed invoices.
- Show `idempotencyKey` and `orderNumber`.

##### Query D: Inspect Refresh Tokens & Security Hashes
- Click collection: `refresh_tokens`
- Filter:
  ```json
  { "revoked": false }
  ```
- **Crucial Viva Talking Point:** Point out to the examiner that `tokenHash` is a 64-character SHA-256 hex digest. Emphasize that plaintext refresh tokens are never persisted to the database, ensuring that a database breach does not allow token forgery!
- Show the `expiresAt` field and explain how MongoDB's background TTL index worker automatically purges expired records.

Turn to [05_JWT_AUTH_AND_SECURITY.md](file:///d:/Projects/WT/Class_React/a-pro-nutrition/docs/viva/05_JWT_AUTH_AND_SECURITY.md) to master the complete JWT authentication migration, cookie security, and CSRF protection.
