import express from "express";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { initCsrf } from "./middleware/csrf.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { validateAuthConfig } from "./config/jwtConfig.js";

dotenv.config();

// Validate authentication configuration at startup
validateAuthConfig();

// Connect to Database
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Security HTTP Headers
app.use(helmet());

// 2. CORS Configuration for React Frontend
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
    credentials: true,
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

// 3. Body Parser Middleware
app.use(express.json());

// 4. Cookie Parser Middleware for JWT & CSRF Tokens
app.use(cookieParser());

// 5. CSRF Token Initialization & Client Cookie Sync
app.use(initCsrf);

// 6. Authentication Routes
app.use("/api/v1/auth", authRoutes);

// 7. Product Catalog Routes
app.use("/api/v1/products", productRoutes);

// 8. Shopping Cart Routes
app.use("/api/v1/cart", cartRoutes);

// 9. Wishlist Routes
app.use("/api/v1/wishlist", wishlistRoutes);

// 10. Order Routes
app.use("/api/v1/orders", orderRoutes);

// 11. User Profile & Address Routes
app.use("/api/v1/user", userRoutes);

// 8. Existing Test Routes (Preserved)
app.get("/", (req, res) => {
  res.send("ProNutrition Backend is running");
});

app.get("/api/v1/test", (req, res) => {
  res.json({
    message: "API is working",
    project: "ProNutrition"
  });
});

app.post("/api/v1/test", (req, res) => {
  res.json({
    received: req.body
  });
});

// 8. Clean 404 Handler for Unmatched Endpoints
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
});

// 9. Centralized Error Handling Middleware
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
