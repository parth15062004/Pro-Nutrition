import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";

/**
 * Standardizes the wishlist response payload.
 * Product details and prices are derived strictly from active MongoDB Product documents.
 *
 * @param {Object} wishlist - Mongoose Wishlist document with populated products
 * @returns {Object} Clean frontend-ready wishlist object
 */
export const formatWishlistResponse = (wishlist) => {
  if (!wishlist || !Array.isArray(wishlist.products) || wishlist.products.length === 0) {
    return {
      success: true,
      wishlist: {
        items: [],
        totalCount: 0
      }
    };
  }

  const items = [];

  for (const product of wishlist.products) {
    // Filter out inactive products or deleted document references
    if (!product || product.isActive === false) {
      continue;
    }

    items.push({
      id: product.slug,
      slug: product.slug,
      name: product.name,
      category: product.category,
      categoryLabel: product.categoryLabel,
      flavor: product.flavor,
      availableFlavors: product.availableFlavors || [product.flavor],
      price: product.price,
      oldPrice: product.oldPrice || null,
      rating: product.rating,
      reviewsCount: product.reviewsCount,
      bestseller: !!product.bestseller,
      tagline: product.tagline,
      visual: product.visual,
      stock: typeof product.stock === "number" ? product.stock : 0,
      inStock: typeof product.stock === "number" ? product.stock > 0 : true
    });
  }

  return {
    success: true,
    wishlist: {
      items,
      totalCount: items.length
    }
  };
};

/**
 * GET /api/v1/wishlist
 * Retrieves the current authenticated user's wishlist.
 */
export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate("products");
    return res.status(200).json(formatWishlistResponse(wishlist));
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/wishlist/items
 * Adds a single product to the authenticated user's wishlist by slug.
 * Uses atomic $addToSet to prevent duplicate entries at the database level.
 */
export const addToWishlist = async (req, res, next) => {
  try {
    const rawSlug = req.body?.productSlug;
    if (!rawSlug || typeof rawSlug !== "string" || !rawSlug.trim()) {
      return res.status(400).json({
        success: false,
        message: "productSlug is required"
      });
    }

    const cleanSlug = rawSlug.trim().toLowerCase();
    const product = await Product.findOne({ slug: cleanSlug, isActive: true });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Active product not found with slug: "${cleanSlug}"`
      });
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { products: product._id } },
      { new: true, upsert: true }
    ).populate("products");

    return res.status(200).json({
      success: true,
      message: `Added ${product.name} to wishlist`,
      ...formatWishlistResponse(wishlist)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/wishlist/items
 * Removes a product from the user's wishlist by slug.
 * Uses atomic $pull; safe and idempotent if the item was already absent.
 */
export const removeFromWishlist = async (req, res, next) => {
  try {
    const rawSlug = req.body?.productSlug || req.query?.productSlug;
    if (!rawSlug || typeof rawSlug !== "string" || !rawSlug.trim()) {
      return res.status(400).json({
        success: false,
        message: "productSlug is required"
      });
    }

    const cleanSlug = rawSlug.trim().toLowerCase();
    const product = await Product.findOne({ slug: cleanSlug });

    let wishlist;
    if (product) {
      wishlist = await Wishlist.findOneAndUpdate(
        { user: req.user._id },
        { $pull: { products: product._id } },
        { new: true }
      ).populate("products");
    } else {
      // If product doesn't exist in DB at all, just return current wishlist
      wishlist = await Wishlist.findOne({ user: req.user._id }).populate("products");
    }

    return res.status(200).json({
      success: true,
      message: "Item removed from wishlist",
      ...formatWishlistResponse(wishlist)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/wishlist/merge
 * Idempotently merges guest wishlist product slugs into the user's server wishlist.
 * Uses database-level $addToSet with $each to guarantee no duplicate entries.
 */
export const mergeWishlist = async (req, res, next) => {
  try {
    // Support either { productSlugs: ["slug1", ...] } or { items: [{ productSlug: "slug1" }, ...] }
    const rawSlugs = Array.isArray(req.body?.productSlugs)
      ? req.body.productSlugs
      : Array.isArray(req.body?.items)
      ? req.body.items.map((i) => i.productSlug || i.id || i.slug).filter(Boolean)
      : [];

    const cleanSlugs = rawSlugs
      .filter((s) => typeof s === "string" && s.trim())
      .map((s) => s.trim().toLowerCase());

    if (cleanSlugs.length === 0) {
      const currentWishlist = await Wishlist.findOne({ user: req.user._id }).populate("products");
      return res.status(200).json(formatWishlistResponse(currentWishlist));
    }

    // Resolve valid active products only
    const activeProducts = await Product.find({
      slug: { $in: cleanSlugs },
      isActive: true
    });

    const validProductIds = activeProducts.map((p) => p._id);
    const validSlugsFound = activeProducts.map((p) => p.slug);
    const skippedSlugs = cleanSlugs.filter((s) => !validSlugsFound.includes(s));

    let wishlist;
    if (validProductIds.length > 0) {
      wishlist = await Wishlist.findOneAndUpdate(
        { user: req.user._id },
        { $addToSet: { products: { $each: validProductIds } } },
        { new: true, upsert: true }
      ).populate("products");
    } else {
      wishlist = await Wishlist.findOne({ user: req.user._id }).populate("products");
    }

    const formatted = formatWishlistResponse(wishlist);
    return res.status(200).json({
      ...formatted,
      mergedCount: validProductIds.length,
      skippedCount: skippedSlugs.length,
      skippedSlugs: skippedSlugs.length > 0 ? skippedSlugs : undefined
    });
  } catch (error) {
    next(error);
  }
};
