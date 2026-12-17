import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"],
      index: true
    },
    productSlug: {
      type: String,
      required: [true, "Product slug is required"],
      lowercase: true,
      trim: true,
      index: true
    },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating cannot exceed 5"],
      validate: {
        validator: Number.isInteger,
        message: "Rating must be an integer between 1 and 5"
      }
    },
    title: {
      type: String,
      trim: true,
      maxlength: [120, "Title cannot exceed 120 characters"],
      default: ""
    },
    comment: {
      type: String,
      required: [true, "Review comment is required"],
      trim: true,
      minlength: [5, "Review comment must be at least 5 characters"],
      maxlength: [2000, "Review comment cannot exceed 2000 characters"]
    },
    verifiedPurchase: {
      type: Boolean,
      default: false,
      required: true
    }
  },
  {
    timestamps: true
  }
);

// Compound unique index enforcing exactly 1 active review per customer per product
reviewSchema.index({ user: 1, product: 1 }, { unique: true });

// Composite indexes for fast sorted querying per product
reviewSchema.index({ product: 1, createdAt: -1 });
reviewSchema.index({ productSlug: 1, createdAt: -1 });

const Review = mongoose.model("Review", reviewSchema);

export default Review;
