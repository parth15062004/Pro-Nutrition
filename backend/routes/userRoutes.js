import express from "express";
import {
  getProfile,
  updateProfile,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress
} from "../controllers/userController.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrf } from "../middleware/csrf.js";

const router = express.Router();

/**
 * All user profile and address management routes require an active session
 */
router.use(requireAuth);

// Profile Endpoints
router.get("/profile", getProfile);
router.patch("/profile", verifyCsrf, updateProfile);

// Address Management Endpoints
router.get("/addresses", getAddresses);
router.post("/addresses", verifyCsrf, addAddress);
router.patch("/addresses/:addressId", verifyCsrf, updateAddress);
router.delete("/addresses/:addressId", verifyCsrf, deleteAddress);
router.patch("/addresses/:addressId/default", verifyCsrf, setDefaultAddress);

export default router;
