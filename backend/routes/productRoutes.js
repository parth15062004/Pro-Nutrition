import express from "express";
import { getProducts, getProductBySlug } from "../controllers/productController.js";
import reviewRoutes from "./reviewRoutes.js";

const router = express.Router();

// Mount reviews sub-routes under /:slug/reviews
router.use("/:slug/reviews", reviewRoutes);

// GET /api/v1/products - Fetch active products with optional category, search, and sort filters
router.get("/", getProducts);

// GET /api/v1/products/:slug - Fetch single active product by slug
router.get("/:slug", getProductBySlug);

export default router;
