import express from "express";
import {
  createCodOrder,
  getMyOrders,
  getOrderByNumber,
  cancelOrder
} from "../controllers/orderController.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrf } from "../middleware/csrf.js";

const router = express.Router();

/**
 * All order routes require authentication
 */
router.use(requireAuth);

/**
 * @route   POST /api/v1/orders
 * @desc    Create a new Cash on Delivery order from the customer's cart
 * @access  Private (Requires CSRF)
 */
router.post("/", verifyCsrf, createCodOrder);

/**
 * @route   GET /api/v1/orders/me
 * @desc    List authenticated customer's past orders
 * @access  Private
 */
router.get("/me", getMyOrders);

/**
 * @route   GET /api/v1/orders/:orderNumber
 * @desc    Get detailed view of a specific order by orderNumber
 * @access  Private
 */
router.get("/:orderNumber", getOrderByNumber);

/**
 * @route   PATCH /api/v1/orders/:orderNumber/cancel
 * @desc    Cancel an order (if placed/processing) and restore inventory
 * @access  Private (Requires CSRF)
 */
router.patch("/:orderNumber/cancel", verifyCsrf, cancelOrder);

export default router;
