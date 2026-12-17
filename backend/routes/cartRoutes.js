import express from "express";
import {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
  mergeCart
} from "../controllers/cartController.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrf } from "../middleware/csrf.js";

const router = express.Router();

// All cart endpoints require an authenticated user session
router.use(requireAuth);

// GET /api/v1/cart — Safe read-only retrieval of current user's cart (CSRF not required)
router.get("/", getCart);

// State-changing cart operations require valid CSRF synchronizer token
router.post("/items", verifyCsrf, addToCart);
router.patch("/items", verifyCsrf, updateCartItemQuantity);
router.delete("/items", verifyCsrf, removeCartItem);
router.delete("/", verifyCsrf, clearCart);
router.post("/merge", verifyCsrf, mergeCart);

export default router;
