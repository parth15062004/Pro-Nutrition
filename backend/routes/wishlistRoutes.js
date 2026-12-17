import express from "express";
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  mergeWishlist
} from "../controllers/wishlistController.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrf } from "../middleware/csrf.js";

const router = express.Router();

// All wishlist endpoints require an authenticated user session
router.use(requireAuth);

// GET /api/v1/wishlist — Safe read-only retrieval of current user's wishlist
router.get("/", getWishlist);

// State-changing operations require valid CSRF synchronizer token
router.post("/items", verifyCsrf, addToWishlist);
router.delete("/items", verifyCsrf, removeFromWishlist);
router.post("/merge", verifyCsrf, mergeWishlist);

export default router;
