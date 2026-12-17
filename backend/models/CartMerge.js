import mongoose from "mongoose";

const cartMergeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true
    },
    mergeId: {
      type: String,
      required: [true, "Merge ID is required"],
      trim: true
    },
    status: {
      type: String,
      enum: ["in_progress", "completed"],
      default: "in_progress"
    },
    fencingToken: {
      type: String
    },
    appliedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Enforce unique compound index so that (user, mergeId) can only be processed once
cartMergeSchema.index({ user: 1, mergeId: 1 }, { unique: true });

// Enforce at most ONE in_progress merge per user to serialize concurrent operations
cartMergeSchema.index(
  { user: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "in_progress" } }
);

const CartMerge = mongoose.model("CartMerge", cartMergeSchema);

export default CartMerge;
