import Product from "../models/Product.js";
import Review from "../models/Review.js";
import Order from "../models/Order.js";

/**
 * Sanitize text to remove HTML tags and control sequences
 */
const sanitizeText = (str) => {
  if (!str || typeof str !== "string") return "";
  return str.replace(/<[^>]*>?/gm, "").trim();
};

/**
 * Format public safe reviewer name (e.g., "John D.")
 * Never exposes email, mobile, or sensitive account fields
 */
const getSafeReviewerName = (name) => {
  if (!name || typeof name !== "string") return "Verified Customer";
  const trimmed = name.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${first} ${lastInitial}.`;
};

/**
 * Recalculate and persist product rating statistics derived from the Review collection
 */
export const recalculateProductRating = async (productId) => {
  const reviews = await Review.find({ product: productId });
  const totalReviews = reviews.length;
  let averageRating = 0;
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  if (totalReviews > 0) {
    const sum = reviews.reduce((acc, r) => {
      const star = r.rating;
      if (distribution[star] !== undefined) {
        distribution[star]++;
      }
      return acc + star;
    }, 0);
    averageRating = Number((sum / totalReviews).toFixed(1));
  }

  await Product.findByIdAndUpdate(productId, {
    rating: averageRating,
    reviewsCount: totalReviews
  });

  return { averageRating, totalReviews, distribution };
};

/**
 * @desc    Fetch reviews and aggregate stats for a product
 * @route   GET /api/v1/products/:slug/reviews
 * @access  Public
 */
export const getProductReviews = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const product = await Product.findOne({ slug: slug.trim(), isActive: true });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // 1. Calculate real review stats
    const allReviews = await Review.find({ product: product._id });
    const totalReviews = allReviews.length;
    let averageRating = 0;
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    if (totalReviews > 0) {
      const sum = allReviews.reduce((acc, r) => {
        if (distribution[r.rating] !== undefined) {
          distribution[r.rating]++;
        }
        return acc + r.rating;
      }, 0);
      averageRating = Number((sum / totalReviews).toFixed(1));
    }

    // 2. Pagination and sorting
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 5));
    const skip = (page - 1) * limit;

    let sortCriteria = { createdAt: -1 };
    if (req.query.sort === "highest") {
      sortCriteria = { rating: -1, createdAt: -1 };
    } else if (req.query.sort === "lowest") {
      sortCriteria = { rating: 1, createdAt: -1 };
    }

    const reviews = await Review.find({ product: product._id })
      .sort(sortCriteria)
      .skip(skip)
      .limit(limit)
      .populate("user", "name");

    const formattedReviews = reviews.map((r) => ({
      _id: r._id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      verifiedPurchase: r.verifiedPurchase,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      user: {
        _id: r.user?._id,
        name: getSafeReviewerName(r.user?.name)
      }
    }));

    return res.status(200).json({
      success: true,
      stats: {
        averageRating,
        totalReviews,
        distribution
      },
      reviews: formattedReviews,
      pagination: {
        page,
        limit,
        totalPages: totalReviews > 0 ? Math.ceil(totalReviews / limit) : 0,
        totalReviews
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Check if current customer is eligible to review the product
 * @route   GET /api/v1/products/:slug/reviews/eligibility
 * @access  Private
 */
export const checkReviewEligibility = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const userId = req.user?._id?.toString() || req.userId?.toString();

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const product = await Product.findOne({ slug: slug.trim(), isActive: true });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // Check if user has an existing review
    const existingReview = await Review.findOne({
      product: product._id,
      user: userId
    });

    // Check if user has an active non-cancelled order containing this product
    const qualifyingOrder = await Order.findOne({
      user: userId,
      status: { $in: ["placed", "processing", "shipped", "delivered"] },
      $or: [
        { "items.product": product._id },
        { "items.productSlug": product.slug }
      ]
    });

    return res.status(200).json({
      success: true,
      eligible: Boolean(qualifyingOrder),
      hasExistingReview: Boolean(existingReview),
      existingReview: existingReview
        ? {
            _id: existingReview._id,
            rating: existingReview.rating,
            title: existingReview.title,
            comment: existingReview.comment,
            verifiedPurchase: existingReview.verifiedPurchase,
            createdAt: existingReview.createdAt,
            updatedAt: existingReview.updatedAt
          }
        : null
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new verified-purchase review for a product
 * @route   POST /api/v1/products/:slug/reviews
 * @access  Private
 */
export const createReview = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const userId = req.user?._id?.toString() || req.userId?.toString();

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const product = await Product.findOne({ slug: slug.trim(), isActive: true });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // 1. Enforce 1 review per customer per product
    const existingReview = await Review.findOne({
      product: product._id,
      user: userId
    });
    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product. You can update your existing review."
      });
    }

    // 2. Verified purchase eligibility check
    const qualifyingOrder = await Order.findOne({
      user: userId,
      status: { $in: ["placed", "processing", "shipped", "delivered"] },
      $or: [
        { "items.product": product._id },
        { "items.productSlug": product.slug }
      ]
    });

    if (!qualifyingOrder) {
      return res.status(403).json({
        success: false,
        message: "A verified purchase is required to review this product"
      });
    }

    // 3. Input validation
    const { rating, title, comment } = req.body;

    if (
      rating === undefined ||
      rating === null ||
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be an integer between 1 and 5"
      });
    }

    const sanitizedTitle = sanitizeText(title || "");
    if (sanitizedTitle.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Title cannot exceed 120 characters"
      });
    }

    const sanitizedComment = sanitizeText(comment || "");
    if (sanitizedComment.length < 5 || sanitizedComment.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Review comment must be between 5 and 2000 characters"
      });
    }

    // 4. Create review
    const review = await Review.create({
      user: userId,
      product: product._id,
      productSlug: product.slug,
      rating,
      title: sanitizedTitle,
      comment: sanitizedComment,
      verifiedPurchase: true
    });

    // 5. Derived rating stats update
    const stats = await recalculateProductRating(product._id);

    const populated = await Review.findById(review._id).populate("user", "name");

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      review: {
        _id: populated._id,
        rating: populated.rating,
        title: populated.title,
        comment: populated.comment,
        verifiedPurchase: populated.verifiedPurchase,
        createdAt: populated.createdAt,
        updatedAt: populated.updatedAt,
        user: {
          _id: populated.user?._id,
          name: getSafeReviewerName(populated.user?.name)
        }
      },
      stats
    });
  } catch (error) {
    // Handle database compound unique index collision
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product. You can update your existing review."
      });
    }
    next(error);
  }
};

/**
 * @desc    Update customer's own review
 * @route   PATCH /api/v1/products/:slug/reviews or /api/v1/products/:slug/reviews/:reviewId
 * @access  Private
 */
export const updateReview = async (req, res, next) => {
  try {
    const { slug, reviewId } = req.params;
    const userId = req.user?._id?.toString() || req.userId?.toString();

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const product = await Product.findOne({ slug: slug.trim(), isActive: true });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    let review;
    if (reviewId) {
      review = await Review.findById(reviewId);
      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found"
        });
      }
      if (review.user.toString() !== userId.toString()) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to update this review"
        });
      }
    } else {
      review = await Review.findOne({ product: product._id, user: userId });
      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found"
        });
      }
    }

    const { rating, title, comment } = req.body;

    if (rating !== undefined) {
      if (
        typeof rating !== "number" ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Rating must be an integer between 1 and 5"
        });
      }
      review.rating = rating;
    }

    if (title !== undefined) {
      const sanitizedTitle = sanitizeText(title);
      if (sanitizedTitle.length > 120) {
        return res.status(400).json({
          success: false,
          message: "Title cannot exceed 120 characters"
        });
      }
      review.title = sanitizedTitle;
    }

    if (comment !== undefined) {
      const sanitizedComment = sanitizeText(comment);
      if (sanitizedComment.length < 5 || sanitizedComment.length > 2000) {
        return res.status(400).json({
          success: false,
          message: "Review comment must be between 5 and 2000 characters"
        });
      }
      review.comment = sanitizedComment;
    }

    await review.save();

    const stats = await recalculateProductRating(product._id);
    const populated = await Review.findById(review._id).populate("user", "name");

    return res.status(200).json({
      success: true,
      message: "Review updated successfully",
      review: {
        _id: populated._id,
        rating: populated.rating,
        title: populated.title,
        comment: populated.comment,
        verifiedPurchase: populated.verifiedPurchase,
        createdAt: populated.createdAt,
        updatedAt: populated.updatedAt,
        user: {
          _id: populated.user?._id,
          name: getSafeReviewerName(populated.user?.name)
        }
      },
      stats
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete customer's own review
 * @route   DELETE /api/v1/products/:slug/reviews or /api/v1/products/:slug/reviews/:reviewId
 * @access  Private
 */
export const deleteReview = async (req, res, next) => {
  try {
    const { slug, reviewId } = req.params;
    const userId = req.user?._id?.toString() || req.userId?.toString();

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const product = await Product.findOne({ slug: slug.trim(), isActive: true });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    let review;
    if (reviewId) {
      review = await Review.findById(reviewId);
      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found"
        });
      }
      if (review.user.toString() !== userId.toString()) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to delete this review"
        });
      }
    } else {
      review = await Review.findOne({ product: product._id, user: userId });
      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found"
        });
      }
    }

    await Review.findByIdAndDelete(review._id);

    const stats = await recalculateProductRating(product._id);

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
      stats
    });
  } catch (error) {
    next(error);
  }
};
