import crypto from "crypto";
import Order from "../models/Order.js";
import OrderIdempotency from "../models/OrderIdempotency.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";

const FREE_SHIPPING_THRESHOLD = 1999;
const STANDARD_SHIPPING_FEE = 99;

/**
 * Validates shipping address fields.
 * Returns normalized address object or null if invalid.
 */
const validateAndNormalizeAddress = (address, user) => {
  const candidate = address || user?.address || {};

  const name = (candidate.name || user?.name || "").trim();
  const phone = (candidate.phone || candidate.mobile || user?.mobile || "").trim();
  const street = (candidate.street || "").trim();
  const city = (candidate.city || "").trim();
  const state = (candidate.state || "").trim();
  const pincode = (candidate.pincode || candidate.postalCode || "").trim();
  const country = (candidate.country || "India").trim();

  if (!name || name.length < 2) {
    return { valid: false, error: "Recipient name is required (at least 2 characters)." };
  }

  // Phone should be at least 10 digits
  const cleanPhone = phone.replace(/\D/g, "");
  if (!phone || cleanPhone.length < 10 || cleanPhone.length > 15) {
    return { valid: false, error: "Valid 10-digit contact phone number is required." };
  }

  if (!street || street.length < 3) {
    return { valid: false, error: "Street delivery address is required (at least 3 characters)." };
  }

  if (!city || city.length < 2) {
    return { valid: false, error: "City is required (at least 2 characters)." };
  }

  if (!state || state.length < 2) {
    return { valid: false, error: "State is required (at least 2 characters)." };
  }

  // Pincode validation: 6 digits for India
  if (!pincode || pincode.length < 4 || pincode.length > 10) {
    return { valid: false, error: "Valid postal pincode is required." };
  }

  return {
    valid: true,
    address: {
      name,
      phone,
      street,
      city,
      state,
      pincode,
      country
    }
  };
};

/**
 * Generates human-readable, unique order number.
 * Format: PRONUT-YYYYMMDD-XXXXXX
 */
const generateOrderNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomHex = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `PRONUT-${dateStr}-${randomHex}`;
};

/**
 * Calculates a deterministic SHA-256 hash of canonical order items and shipping address.
 * Used to detect whether an idempotency key is being reused with a materially different payload.
 */
const computePayloadHash = (items, address) => {
  const canonical = {
    items: items
      .map((it) => ({
        variantSku: it.variantSku,
        quantity: it.quantity,
        price: it.price
      }))
      .sort((a, b) => a.variantSku.localeCompare(b.variantSku)),
    shippingAddress: {
      name: address.name.toLowerCase().trim(),
      phone: address.phone.replace(/\D/g, ""),
      street: address.street.toLowerCase().trim(),
      city: address.city.toLowerCase().trim(),
      state: address.state.toLowerCase().trim(),
      pincode: address.pincode.trim(),
      country: (address.country || "india").toLowerCase().trim()
    }
  };

  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
};

/**
 * POST /api/v1/orders
 * Creates a new Cash on Delivery order from the customer's authenticated cart.
 * Mandatory idempotencyKey prevents double-order creation under network retries or concurrent clicks.
 */
export const createCodOrder = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Mandatory Idempotency Key Validation
    const rawKey = req.headers["x-idempotency-key"] || req.body?.idempotencyKey;
    if (!rawKey || typeof rawKey !== "string" || !rawKey.trim()) {
      return res.status(400).json({
        success: false,
        message: "Idempotency key is required for checkout. Please provide 'x-idempotency-key' header or 'idempotencyKey' in request body."
      });
    }
    const idempotencyKey = rawKey.trim();

    // 2. Validate Shipping Address
    const addressCheck = validateAndNormalizeAddress(req.body?.shippingAddress, req.user);
    if (!addressCheck.valid) {
      return res.status(400).json({
        success: false,
        message: addressCheck.error
      });
    }
    const shippingAddress = addressCheck.address;

    // 3. Early Check for Existing Completed or In-Progress Idempotency Record
    const existingIdempotency = await OrderIdempotency.findOne({ user: userId, idempotencyKey });
    if (existingIdempotency) {
      if (existingIdempotency.status === "completed") {
        const completedOrder = await Order.findById(existingIdempotency.order);
        if (completedOrder) {
          // Verify that incoming shipping address matches the completed order
          const addressMatches =
            shippingAddress.name.toLowerCase() === completedOrder.shippingAddress.name.toLowerCase() &&
            shippingAddress.phone.replace(/\D/g, "") === completedOrder.shippingAddress.phone.replace(/\D/g, "") &&
            shippingAddress.street.toLowerCase() === completedOrder.shippingAddress.street.toLowerCase() &&
            shippingAddress.city.toLowerCase() === completedOrder.shippingAddress.city.toLowerCase() &&
            shippingAddress.pincode === completedOrder.shippingAddress.pincode;

          if (!addressMatches) {
            return res.status(422).json({
              success: false,
              message: "Idempotency key reuse with mismatched request payload. A different cart or shipping address requires a new idempotency key."
            });
          }

          // If user still has items in cart, ensure they are not attempting to checkout a different cart with old key
          const currentCart = await Cart.findOne({ user: userId });
          if (currentCart && Array.isArray(currentCart.items) && currentCart.items.length > 0) {
            return res.status(422).json({
              success: false,
              message: "Idempotency key reuse with mismatched request payload. A different cart or shipping address requires a new idempotency key."
            });
          }

          return res.status(200).json({
            success: true,
            isIdempotentReplay: true,
            message: "Order already submitted and processed.",
            order: completedOrder
          });
        }
      }

      if (existingIdempotency.status === "in_progress") {
        const leaseAgeMs = Date.now() - new Date(existingIdempotency.updatedAt).getTime();
        if (leaseAgeMs <= 15000) {
          // Bounded wait up to 1500ms
          const waitStart = Date.now();
          while (Date.now() - waitStart < 1500) {
            await new Promise((r) => setTimeout(r, 100));
            const refreshed = await OrderIdempotency.findById(existingIdempotency._id);
            if (refreshed?.status === "completed") {
              const completedOrder = await Order.findById(refreshed.order);
              if (completedOrder) {
                return res.status(200).json({
                  success: true,
                  isIdempotentReplay: true,
                  message: "Order already submitted and processed.",
                  order: completedOrder
                });
              }
            }
            if (refreshed?.status === "failed") {
              break;
            }
          }

          const stillActive = await OrderIdempotency.findById(existingIdempotency._id);
          if (stillActive?.status === "in_progress") {
            return res.status(409).json({
              success: false,
              message: "A checkout request with this idempotency key is currently processing. Please do not retry concurrently."
            });
          }
        }
      }
    }

    // 4. Fetch user's cart populated with product documents
    const cart = await Cart.findOne({ user: userId }).populate("items.product");
    if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty. Please add items to your cart before checking out."
      });
    }

    // 4. Verify catalog availability, validate variant existence, and prepare snapshot items
    const preparedItems = [];
    for (const item of cart.items) {
      const product = item.product;

      if (!product || !product.isActive) {
        return res.status(400).json({
          success: false,
          message: `Product "${product ? product.name : "Unknown"}" is no longer active or available.`
        });
      }

      const variant = Array.isArray(product.variants)
        ? product.variants.find((v) => v.sku === item.variantSku)
        : null;

      if (!variant) {
        return res.status(400).json({
          success: false,
          message: `Variant SKU "${item.variantSku}" for product "${product.name}" was not found.`
        });
      }

      const effectiveStock = Math.min(
        typeof product.stock === "number" ? product.stock : 0,
        typeof variant.stock === "number" ? variant.stock : 0
      );

      if (effectiveStock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name} (${variant.flavor})". Requested: ${item.quantity}, Available: ${effectiveStock}.`
        });
      }

      // Authoritative server-side pricing derived directly from catalog
      const unitPrice = typeof variant.price === "number" ? variant.price : product.price;
      const lineTotal = unitPrice * item.quantity;

      preparedItems.push({
        product: product._id,
        productSlug: product.slug,
        name: product.name,
        variantSku: variant.sku,
        flavor: variant.flavor,
        size: variant.size || "Standard",
        price: unitPrice,
        quantity: item.quantity,
        lineTotal,
        visual: product.visual || null,
        thumbnail: product.thumbnail || (product.images && product.images[0]) || null
      });
    }

    if (preparedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid items could be processed from your cart."
      });
    }

    // 5. Compute Payload Fingerprint for Idempotency Protection
    const payloadHash = computePayloadHash(preparedItems, shippingAddress);

    // 6. Check existing idempotency record
    let idempotencyRecord = await OrderIdempotency.findOne({ user: userId, idempotencyKey });

    if (idempotencyRecord) {
      // 6a. Mismatched payload: reject key reuse with different parameters
      if (idempotencyRecord.payloadHash !== payloadHash) {
        return res.status(422).json({
          success: false,
          message: "Idempotency key reuse with mismatched request payload. A different cart or shipping address requires a new idempotency key."
        });
      }

      // 6b. Already completed: return cached order replay
      if (idempotencyRecord.status === "completed") {
        const existingOrder = await Order.findById(idempotencyRecord.order);
        if (existingOrder) {
          return res.status(200).json({
            success: true,
            isIdempotentReplay: true,
            message: "Order already submitted and processed.",
            order: existingOrder
          });
        }
      }

      // 6c. In progress: check for lease expiration or bounded wait
      if (idempotencyRecord.status === "in_progress") {
        const leaseAgeMs = Date.now() - new Date(idempotencyRecord.updatedAt).getTime();

        if (leaseAgeMs > 15000) {
          // Stale in-progress lease (> 15s): reclaim ownership
          idempotencyRecord.fencingToken = crypto.randomUUID();
          idempotencyRecord.updatedAt = new Date();
          await idempotencyRecord.save();
        } else {
          // Active in-progress lease: wait briefly (bounded wait up to 1500ms)
          const waitStart = Date.now();
          while (Date.now() - waitStart < 1500) {
            await new Promise((r) => setTimeout(r, 100));
            const refreshed = await OrderIdempotency.findById(idempotencyRecord._id);
            if (refreshed?.status === "completed") {
              const completedOrder = await Order.findById(refreshed.order);
              if (completedOrder) {
                return res.status(200).json({
                  success: true,
                  isIdempotentReplay: true,
                  message: "Order already submitted and processed.",
                  order: completedOrder
                });
              }
            }
            if (refreshed?.status === "failed") {
              break;
            }
          }

          // If still in progress after bounded wait, return 409 Conflict
          const stillActive = await OrderIdempotency.findById(idempotencyRecord._id);
          if (stillActive?.status === "in_progress") {
            return res.status(409).json({
              success: false,
              message: "A checkout request with this idempotency key is currently processing. Please do not retry concurrently."
            });
          }
        }
      }
    }

    // 7. Acquire In-Progress Lease if not already holding one
    if (!idempotencyRecord || idempotencyRecord.status === "failed") {
      const fencingToken = crypto.randomUUID();
      try {
        idempotencyRecord = await OrderIdempotency.create({
          user: userId,
          idempotencyKey,
          payloadHash,
          status: "in_progress",
          fencingToken
        });
      } catch (leaseErr) {
        if (leaseErr.code === 11000) {
          // Concurrent duplicate insertion: check if completed or in-progress
          const concurrent = await OrderIdempotency.findOne({ user: userId, idempotencyKey });
          if (concurrent?.status === "completed") {
            const completedOrder = await Order.findById(concurrent.order);
            if (completedOrder) {
              return res.status(200).json({
                success: true,
                isIdempotentReplay: true,
                message: "Order already submitted and processed.",
                order: completedOrder
              });
            }
          }
          return res.status(409).json({
            success: false,
            message: "A checkout request is already currently being processed for this account. Please wait a moment."
          });
        }
        throw leaseErr;
      }
    }

    // 8. Server-side totals calculation
    const subtotal = preparedItems.reduce((acc, it) => acc + it.lineTotal, 0);
    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const tax = 0; // GST inclusive in INR catalog prices
    const total = subtotal + shippingFee + tax;

    // 9. Atomic Variant-Level Stock Deduction with $elemMatch & Compensating Rollback
    // Using $elemMatch guarantees that the SKU and required stock belong to the SAME variant element,
    // and the positional $ operator targets that exact matched variant.
    const deductedItems = [];
    let deductionFailed = false;
    let failureReason = "";

    for (const item of preparedItems) {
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

      if (!updatedProduct) {
        deductionFailed = true;
        failureReason = `Stock for "${item.name} (${item.flavor})" is no longer available.`;
        break;
      }

      deductedItems.push(item);
    }

    if (deductionFailed) {
      // Compensating rollback for any items already decremented
      for (const item of deductedItems) {
        try {
          await Product.updateOne(
            {
              _id: item.product,
              variants: {
                $elemMatch: { sku: item.variantSku }
              }
            },
            {
              $inc: {
                stock: item.quantity,
                "variants.$.stock": item.quantity
              }
            }
          );
        } catch (rbErr) {
          console.error("Critical: Stock rollback failure for variant:", item.variantSku, rbErr.message);
        }
      }

      // Mark idempotency lease as failed so user can modify cart and retry
      await OrderIdempotency.deleteOne({ _id: idempotencyRecord._id });

      return res.status(400).json({
        success: false,
        message: failureReason
      });
    }

    // 10. Create Order Record with Collision Retry
    let order = null;
    let attempts = 0;

    while (attempts < 3) {
      attempts++;
      const orderNumber = generateOrderNumber();

      try {
        order = await Order.create({
          user: userId,
          orderNumber,
          items: preparedItems,
          shippingAddress,
          currency: "INR",
          subtotal,
          shippingFee,
          tax,
          total,
          paymentMethod: "COD",
          paymentStatus: "unpaid",
          status: "placed",
          idempotencyKey,
          payloadHash
        });
        break;
      } catch (err) {
        // Retry on rare orderNumber collision
        if (err.code === 11000 && err.keyPattern?.orderNumber && attempts < 3) {
          continue;
        }

        // Any other database error: roll back deducted inventory before propagating error
        for (const item of deductedItems) {
          try {
            await Product.updateOne(
              {
                _id: item.product,
                variants: {
                  $elemMatch: { sku: item.variantSku }
                }
              },
              {
                $inc: {
                  stock: item.quantity,
                  "variants.$.stock": item.quantity
                }
              }
            );
          } catch (rbErr) {
            console.error("Critical: Stock rollback failure for variant:", item.variantSku, rbErr.message);
          }
        }

        await OrderIdempotency.deleteOne({ _id: idempotencyRecord._id });
        throw err;
      }
    }

    if (!order) {
      // Roll back deducted inventory
      for (const item of deductedItems) {
        try {
          await Product.updateOne(
            {
              _id: item.product,
              variants: {
                $elemMatch: { sku: item.variantSku }
              }
            },
            {
              $inc: {
                stock: item.quantity,
                "variants.$.stock": item.quantity
              }
            }
          );
        } catch (rbErr) {
          console.error("Critical: Stock rollback failure for variant:", item.variantSku, rbErr.message);
        }
      }

      await OrderIdempotency.deleteOne({ _id: idempotencyRecord._id });

      return res.status(500).json({
        success: false,
        message: "Failed to generate unique order number. Please try again."
      });
    }

    // 11. Finalize Idempotency Record
    await OrderIdempotency.updateOne(
      { _id: idempotencyRecord._id },
      {
        $set: {
          status: "completed",
          order: order._id,
          orderNumber: order.orderNumber
        }
      }
    );

    // 12. Clear Cart after successful order placement
    try {
      cart.items = [];
      await cart.save();
    } catch (cartErr) {
      console.warn("Non-fatal warning: failed to empty cart after order creation:", cartErr.message);
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully via Cash on Delivery",
      order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/orders/me
 * Lists all orders placed by the authenticated customer in descending chronological order.
 */
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/orders/:orderNumber
 * Retrieves details for a specific order by orderNumber.
 * Enforces ownership access control: only the owner may view their order.
 */
export const getOrderByNumber = async (req, res, next) => {
  try {
    const orderNumber = req.params.orderNumber ? req.params.orderNumber.toUpperCase().trim() : "";

    const order = await Order.findOne({ orderNumber });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order "${orderNumber}" not found.`
      });
    }

    // Ownership check: must belong to the authenticated user
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to view this order."
      });
    }

    return res.status(200).json({
      success: true,
      order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/orders/:orderNumber/cancel
 * Cancels an order if in permitted state ("placed" or "processing") and restores inventory.
 */
export const cancelOrder = async (req, res, next) => {
  try {
    const orderNumber = req.params.orderNumber ? req.params.orderNumber.toUpperCase().trim() : "";

    const order = await Order.findOne({ orderNumber });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order "${orderNumber}" not found.`
      });
    }

    // Ownership check
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to cancel this order."
      });
    }

    // Check cancellation eligibility
    if (order.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Order is already cancelled."
      });
    }

    if (order.status === "shipped") {
      return res.status(400).json({
        success: false,
        message: "Orders that have already shipped cannot be cancelled online. Please contact support."
      });
    }

    if (order.status === "delivered") {
      return res.status(400).json({
        success: false,
        message: "Delivered orders cannot be cancelled."
      });
    }

    if (!["placed", "processing"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Orders in "${order.status}" status cannot be cancelled.`
      });
    }

    // Atomically transition status to 'cancelled' to prevent race-condition double cancellation
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        user: req.user._id,
        status: { $in: ["placed", "processing"] }
      },
      {
        $set: {
          status: "cancelled",
          cancelledAt: new Date()
        }
      },
      { returnDocument: "after", new: true }
    );

    if (!updatedOrder) {
      return res.status(400).json({
        success: false,
        message: "Order cancellation failed or status was changed concurrently."
      });
    }

    // Restore stock for all purchased items using $elemMatch
    for (const item of updatedOrder.items) {
      try {
        await Product.updateOne(
          {
            _id: item.product,
            variants: {
              $elemMatch: { sku: item.variantSku }
            }
          },
          {
            $inc: {
              stock: item.quantity,
              "variants.$.stock": item.quantity
            }
          }
        );
      } catch (restockErr) {
        console.error("Critical: Failed to restore stock on order cancellation for variant:", item.variantSku, restockErr.message);
      }
    }

    // Review Verification Sync:
    // If user has written a review for any cancelled item, check if they still have
    // another qualifying order. If not, update verifiedPurchase to false.
    for (const item of updatedOrder.items) {
      try {
        const review = await Review.findOne({
          user: req.user._id,
          product: item.product
        });

        if (review && review.verifiedPurchase) {
          const remainingQualifying = await Order.findOne({
            user: req.user._id,
            _id: { $ne: updatedOrder._id },
            status: { $in: ["placed", "processing", "shipped", "delivered"] },
            $or: [
              { "items.product": item.product },
              { "items.productSlug": item.productSlug }
            ]
          });

          if (!remainingQualifying) {
            review.verifiedPurchase = false;
            await review.save();
          }
        }
      } catch (revErr) {
        console.warn("Non-fatal review verification sync failure:", revErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: `Order ${updatedOrder.orderNumber} has been cancelled successfully`,
      order: updatedOrder
    });
  } catch (error) {
    next(error);
  }
};
