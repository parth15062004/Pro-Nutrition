import express from "express";
import {
  getProductReviews,
  checkReviewEligibility,
  createReview,
  updateReview,
  deleteReview
} from "../controllers/reviewController.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrf } from "../middleware/csrf.js";

const router = express.Router({ mergeParams: true });

// Public: Get reviews & aggregate stats for a product
router.get("/", getProductReviews);

// Private: Check user review eligibility for this product
router.get("/eligibility", requireAuth, checkReviewEligibility);

// Private: Create a new verified purchase review
router.post("/", requireAuth, verifyCsrf, createReview);

// Private: Update customer's review (by slug or explicit ID)
router.patch("/", requireAuth, verifyCsrf, updateReview);
router.patch("/:reviewId", requireAuth, verifyCsrf, updateReview);

// Private: Delete customer's review (by slug or explicit ID)
router.delete("/", requireAuth, verifyCsrf, deleteReview);
router.delete("/:reviewId", requireAuth, verifyCsrf, deleteReview);

export default router;
