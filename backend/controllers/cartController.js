import crypto from "crypto";
import Cart from "../models/Cart.js";
import CartMerge from "../models/CartMerge.js";
import Product from "../models/Product.js";

/**
 * Normalizes and formats the cart document into a comprehensive frontend-ready payload.
 * Authoritative prices, names, visuals, and stock are derived directly from populated Product documents.
 *
 * @param {Object} cart - Mongoose Cart document with populated items.product
 * @returns {Object} Clean standardized cart response object
 */
export const formatCartResponse = (cart) => {
  if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
    return {
      success: true,
      cart: {
        items: [],
        totalQuantity: 0,
        subtotal: 0
      }
    };
  }

  const items = [];

  for (const item of cart.items) {
    const product = item.product;
    // Skip orphaned product references if a product was purged from database
    if (!product || !product.isActive) {
      continue;
    }

    const variant = Array.isArray(product.variants)
      ? product.variants.find((v) => v.sku === item.variantSku)
      : null;

    if (!variant) {
      continue;
    }

    const effectiveStock = Math.min(
      typeof product.stock === "number" ? product.stock : 0,
      typeof variant.stock === "number" ? variant.stock : 0
    );

    const inStock = effectiveStock > 0 && effectiveStock >= item.quantity;
    const price = typeof variant.price === "number" ? variant.price : product.price;
    const oldPrice = typeof variant.oldPrice === "number" ? variant.oldPrice : product.oldPrice || null;
    const lineTotal = price * item.quantity;

    items.push({
      product: {
        id: product.slug,
        slug: product.slug,
        name: product.name,
        category: product.category,
        categoryLabel: product.categoryLabel,
        visual: product.visual,
        thumbnail: product.thumbnail || (product.images && product.images[0]) || null
      },
      variantSku: variant.sku,
      flavor: variant.flavor,
      size: variant.size || "Standard",
      price,
      oldPrice,
      quantity: item.quantity,
      stock: effectiveStock,
      inStock,
      lineTotal
    });
  }

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  return {
    success: true,
    cart: {
      items,
      totalQuantity,
      subtotal
    }
  };
};

/**
 * GET /api/v1/cart
 * Returns the authenticated user's cart.
 * If user has no cart document yet, returns an empty cart envelope.
 */
export const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");

    if (!cart) {
      return res.status(200).json({
        success: true,
        cart: {
          items: [],
          totalQuantity: 0,
          subtotal: 0
        }
      });
    }

    return res.status(200).json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/cart/items
 * Adds a product variant to the authenticated user's cart.
 * If line item already exists, increments quantity.
 */
export const addToCart = async (req, res, next) => {
  try {
    const { productSlug, variantSku, quantity = 1 } = req.body;

    if (!productSlug || typeof productSlug !== "string" || !productSlug.trim()) {
      return res.status(400).json({
        success: false,
        message: "productSlug is required and must be a non-empty string"
      });
    }

    if (!variantSku || typeof variantSku !== "string" || !variantSku.trim()) {
      return res.status(400).json({
        success: false,
        message: "variantSku is required and must be a non-empty string"
      });
    }

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer (minimum 1)"
      });
    }

    if (parsedQty > 50) {
      return res.status(400).json({
        success: false,
        message: "Maximum 50 units allowed per item addition"
      });
    }

    // Resolve authoritative product from MongoDB
    const cleanSlug = productSlug.trim().toLowerCase();
    const product = await Product.findOne({ slug: cleanSlug });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product not found with slug: "${cleanSlug}"`
      });
    }

    if (!product.isActive) {
      return res.status(400).json({
        success: false,
        message: `Product "${product.name}" is currently inactive`
      });
    }

    // Verify variant belongs to this specific product
    const normalizedSku = variantSku.trim().toUpperCase();
    const variant = Array.isArray(product.variants)
      ? product.variants.find((v) => v.sku === normalizedSku)
      : null;

    if (!variant) {
      return res.status(400).json({
        success: false,
        message: `Variant with SKU "${normalizedSku}" does not belong to product "${product.slug}"`
      });
    }

    // Verify inventory availability
    const effectiveStock = Math.min(
      typeof product.stock === "number" ? product.stock : 0,
      typeof variant.stock === "number" ? variant.stock : 0
    );

    if (effectiveStock <= 0) {
      return res.status(400).json({
        success: false,
        message: `Selected variant "${variant.flavor}" of "${product.name}" is currently out of stock`
      });
    }

    // Retrieve or create user's Cart
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    // Check if line item already exists in cart
    const existingIndex = cart.items.findIndex(
      (item) => item.product.equals(product._id) && item.variantSku === normalizedSku
    );

    if (existingIndex > -1) {
      const newTotalQty = cart.items[existingIndex].quantity + parsedQty;

      if (newTotalQty > effectiveStock) {
        return res.status(400).json({
          success: false,
          message: `Cannot add ${parsedQty} more. Requested total (${newTotalQty}) exceeds available stock (${effectiveStock} available).`
        });
      }

      // Check aggregate product-level cap across all variants of this product
      const otherVariantsQty = cart.items
        .filter((item, idx) => idx !== existingIndex && item.product.equals(product._id))
        .reduce((sum, item) => sum + item.quantity, 0);

      if (otherVariantsQty + newTotalQty > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Total requested across all variants exceeds product stock cap (${product.stock} available).`
        });
      }

      cart.items[existingIndex].quantity = newTotalQty;
    } else {
      if (parsedQty > effectiveStock) {
        return res.status(400).json({
          success: false,
          message: `Requested quantity (${parsedQty}) exceeds available stock (${effectiveStock} available).`
        });
      }

      const otherVariantsQty = cart.items
        .filter((item) => item.product.equals(product._id))
        .reduce((sum, item) => sum + item.quantity, 0);

      if (otherVariantsQty + parsedQty > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Total requested across all variants exceeds product stock cap (${product.stock} available).`
        });
      }

      cart.items.push({
        product: product._id,
        variantSku: normalizedSku,
        quantity: parsedQty
      });
    }

    await cart.save();
    await cart.populate("items.product");

    return res.status(200).json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/cart/items
 * Sets the explicit quantity for an existing cart line item.
 */
export const updateCartItemQuantity = async (req, res, next) => {
  try {
    const { productSlug, variantSku, quantity } = req.body;

    if (!productSlug || typeof productSlug !== "string" || !productSlug.trim()) {
      return res.status(400).json({
        success: false,
        message: "productSlug is required"
      });
    }

    if (!variantSku || typeof variantSku !== "string" || !variantSku.trim()) {
      return res.status(400).json({
        success: false,
        message: "variantSku is required"
      });
    }

    if (quantity === undefined || quantity === null) {
      return res.status(400).json({
        success: false,
        message: "quantity is required"
      });
    }

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer (minimum 1). Use DELETE to remove an item."
      });
    }

    const cleanSlug = productSlug.trim().toLowerCase();
    const product = await Product.findOne({ slug: cleanSlug });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product not found with slug: "${cleanSlug}"`
      });
    }

    const normalizedSku = variantSku.trim().toUpperCase();
    const variant = Array.isArray(product.variants)
      ? product.variants.find((v) => v.sku === normalizedSku)
      : null;

    if (!variant) {
      return res.status(400).json({
        success: false,
        message: `Variant with SKU "${normalizedSku}" does not belong to product "${product.slug}"`
      });
    }

    const effectiveStock = Math.min(
      typeof product.stock === "number" ? product.stock : 0,
      typeof variant.stock === "number" ? variant.stock : 0
    );

    if (parsedQty > effectiveStock) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity (${parsedQty}) exceeds available stock (${effectiveStock} available).`
      });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Cart is empty"
      });
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.product.equals(product._id) && item.variantSku === normalizedSku
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: `Item with SKU "${normalizedSku}" not found in cart`
      });
    }

    // Check aggregate product-level cap across other variants
    const otherVariantsQty = cart.items
      .filter((item, idx) => idx !== itemIndex && item.product.equals(product._id))
      .reduce((sum, item) => sum + item.quantity, 0);

    if (otherVariantsQty + parsedQty > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Total requested across all variants exceeds product stock cap (${product.stock} available).`
      });
    }

    cart.items[itemIndex].quantity = parsedQty;
    await cart.save();
    await cart.populate("items.product");

    return res.status(200).json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/cart/items
 * Removes a specific product variant line item from the user's cart.
 */
export const removeCartItem = async (req, res, next) => {
  try {
    const productSlug = req.body?.productSlug || req.query?.productSlug;
    const variantSku = req.body?.variantSku || req.query?.variantSku;

    if (!productSlug || typeof productSlug !== "string" || !productSlug.trim()) {
      return res.status(400).json({
        success: false,
        message: "productSlug is required"
      });
    }

    if (!variantSku || typeof variantSku !== "string" || !variantSku.trim()) {
      return res.status(400).json({
        success: false,
        message: "variantSku is required"
      });
    }

    const cleanSlug = productSlug.trim().toLowerCase();
    const product = await Product.findOne({ slug: cleanSlug });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product not found with slug: "${cleanSlug}"`
      });
    }

    const normalizedSku = variantSku.trim().toUpperCase();
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart || cart.items.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Cart is empty"
      });
    }

    const initialLength = cart.items.length;
    cart.items = cart.items.filter(
      (item) => !(item.product.equals(product._id) && item.variantSku === normalizedSku)
    );

    if (cart.items.length === initialLength) {
      return res.status(404).json({
        success: false,
        message: `Item with SKU "${normalizedSku}" not found in cart`
      });
    }

    await cart.save();
    await cart.populate("items.product");

    return res.status(200).json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/cart
 * Clears all items from the user's cart without deleting the cart or user document.
 */
export const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });

    if (cart) {
      cart.items = [];
      await cart.save();
    }

    return res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      cart: {
        items: [],
        totalQuantity: 0,
        subtotal: 0
      }
    });
  } catch (error) {
    next(error);
  }
};

const STALE_MERGE_LOCK_MS = 10000; // 10 seconds bounded stale recovery

/**
 * POST /api/v1/cart/merge
 * Idempotently merges guest cart items into the authenticated user's cart.
 * Supports a stable `mergeId` idempotency key.
 *
 * - If the same user retries with the same `mergeId`, returns current authoritative cart
 *   without re-applying quantities.
 * - Stale in-progress locks from interrupted processes are automatically recovered.
 * - Overlapping merges for the same user (same or different mergeId) are serialized safely.
 * - Items that are invalid, inactive, or out-of-stock are skipped gracefully.
 */
export const mergeCart = async (req, res, next) => {
  let mergeRecord = null;
  let fencingToken = null;
  const rawMergeId =
    typeof req.body?.mergeId === "string" && req.body.mergeId.trim()
      ? req.body.mergeId.trim()
      : null;

  try {
    const { items = [] } = req.body;

    // 1. Idempotency Check: Was this exact mergeId already completed for this user?
    if (rawMergeId) {
      const alreadyCompleted = await CartMerge.findOne({
        user: req.user._id,
        mergeId: rawMergeId,
        status: "completed"
      });

      if (alreadyCompleted) {
        const existingCart = await Cart.findOne({ user: req.user._id }).populate("items.product");
        return res.status(200).json(formatCartResponse(existingCart));
      }

      // Check if already recorded on the cart ledger
      const cartWithMerge = await Cart.findOne({
        user: req.user._id,
        appliedMergeIds: rawMergeId
      }).populate("items.product");

      if (cartWithMerge) {
        return res.status(200).json(formatCartResponse(cartWithMerge));
      }

      // 2. Acquire in_progress lock for this user (serializes concurrent operations & recovers stale locks)
      let lockAcquired = false;
      fencingToken = crypto.randomUUID();
      const startTime = Date.now();
      const MAX_WAIT_MS = 4000;

      while (!lockAcquired && Date.now() - startTime < MAX_WAIT_MS) {
        try {
          mergeRecord = await CartMerge.create({
            user: req.user._id,
            mergeId: rawMergeId,
            status: "in_progress",
            fencingToken
          });
          lockAcquired = true;
        } catch (err) {
          if (err.code === 11000) {
            // Check if our exact mergeId was completed by another thread
            const completed = await CartMerge.findOne({
              user: req.user._id,
              mergeId: rawMergeId,
              status: "completed"
            });
            if (completed) {
              const freshCart = await Cart.findOne({ user: req.user._id }).populate("items.product");
              return res.status(200).json(formatCartResponse(freshCart));
            }

            // Check if there is an in_progress lock holding up execution
            const activeLock = await CartMerge.findOne({
              user: req.user._id,
              status: "in_progress"
            });

            if (activeLock) {
              const lockAge = Date.now() - new Date(activeLock.updatedAt || activeLock.appliedAt).getTime();
              if (lockAge > STALE_MERGE_LOCK_MS) {
                // Stale lock recovery from terminated/crashed process
                await CartMerge.deleteOne({ _id: activeLock._id });
                continue; // Retry acquisition immediately
              }
            }

            // Wait briefly before retrying lock acquisition
            await new Promise((resolve) => setTimeout(resolve, 50));
          } else {
            throw err;
          }
        }
      }

      if (!lockAcquired) {
        return res.status(409).json({
          success: false,
          message: "Another cart operation is currently in progress for this account. Please retry."
        });
      }
    }

    // 3. Load or initialize authoritative cart fresh after acquiring lock
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [], appliedMergeIds: [] });
    }

    if (!Array.isArray(items) || items.length === 0) {
      if (rawMergeId) {
        if (!Array.isArray(cart.appliedMergeIds)) cart.appliedMergeIds = [];
        if (!cart.appliedMergeIds.includes(rawMergeId)) {
          cart.appliedMergeIds.push(rawMergeId);
        }
        await cart.save();
        if (mergeRecord) {
          mergeRecord.status = "completed";
          await mergeRecord.save();
        }
      }
      await cart.populate("items.product");
      return res.status(200).json(formatCartResponse(cart));
    }

    for (const guestItem of items) {
      // Heartbeat: renew lock timestamp during active processing so slow merges are not falsely reclaimed
      if (mergeRecord && fencingToken) {
        await CartMerge.updateOne(
          { _id: mergeRecord._id, fencingToken, status: "in_progress" },
          { $set: { updatedAt: new Date() } }
        );
      }

      if (!guestItem || !guestItem.productSlug || !guestItem.variantSku) {
        continue;
      }

      const parsedQty = Number(guestItem.quantity);
      if (!Number.isInteger(parsedQty) || parsedQty < 1) {
        continue;
      }

      const cleanSlug = String(guestItem.productSlug).trim().toLowerCase();
      const product = await Product.findOne({ slug: cleanSlug, isActive: true });
      if (!product) continue;

      const normalizedSku = String(guestItem.variantSku).trim().toUpperCase();
      const variant = Array.isArray(product.variants)
        ? product.variants.find((v) => v.sku === normalizedSku)
        : null;
      if (!variant) continue;

      const effectiveStock = Math.min(
        typeof product.stock === "number" ? product.stock : 0,
        typeof variant.stock === "number" ? variant.stock : 0
      );
      if (effectiveStock <= 0) continue;

      const existingIndex = cart.items.findIndex(
        (item) => item.product.equals(product._id) && item.variantSku === normalizedSku
      );

      if (existingIndex > -1) {
        // Combine quantities capped at available stock
        const combined = Math.min(
          cart.items[existingIndex].quantity + parsedQty,
          effectiveStock,
          typeof product.stock === "number" ? product.stock : effectiveStock
        );
        cart.items[existingIndex].quantity = combined;
      } else {
        const addQty = Math.min(
          parsedQty,
          effectiveStock,
          typeof product.stock === "number" ? product.stock : effectiveStock
        );
        cart.items.push({
          product: product._id,
          variantSku: normalizedSku,
          quantity: addQty
        });
      }
    }

    if (rawMergeId) {
      if (!Array.isArray(cart.appliedMergeIds)) {
        cart.appliedMergeIds = [];
      }
      if (!cart.appliedMergeIds.includes(rawMergeId)) {
        cart.appliedMergeIds.push(rawMergeId);
      }
    }

    // Fencing check: verify lock has not been reclaimed or stolen before committing to database
    if (mergeRecord && fencingToken) {
      const activeLock = await CartMerge.findOne({
        _id: mergeRecord._id,
        fencingToken,
        status: "in_progress"
      });
      if (!activeLock) {
        return res.status(409).json({
          success: false,
          message: "Merge lock expired or was reclaimed by another operation. Please retry."
        });
      }
    }

    await cart.save();

    if (mergeRecord) {
      mergeRecord.status = "completed";
      await mergeRecord.save();
    }

    await cart.populate("items.product");

    return res.status(200).json(formatCartResponse(cart));
  } catch (error) {
    if (mergeRecord && mergeRecord.status === "in_progress" && fencingToken) {
      try {
        await CartMerge.deleteOne({ _id: mergeRecord._id, fencingToken });
      } catch {
        // Ignore secondary cleanup error
      }
    }
    next(error);
  }
};
