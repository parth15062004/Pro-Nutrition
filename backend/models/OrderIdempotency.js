import mongoose from "mongoose";

const orderIdempotencySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true
    },
    idempotencyKey: {
      type: String,
      required: [true, "Idempotency key is required"],
      trim: true
    },
    payloadHash: {
      type: String,
      required: [true, "Payload hash is required"],
      trim: true
    },
    status: {
      type: String,
      enum: ["in_progress", "completed", "failed"],
      default: "in_progress",
      index: true
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null
    },
    orderNumber: {
      type: String,
      default: null
    },
    fencingToken: {
      type: String,
      required: true
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours TTL
    }
  },
  {
    timestamps: true
  }
);

// Enforce unique (user, idempotencyKey) so that an idempotency key per user cannot be duplicated
orderIdempotencySchema.index({ user: 1, idempotencyKey: 1 }, { unique: true });

// Enforce at most ONE in_progress checkout per user to prevent concurrent checkout races
orderIdempotencySchema.index(
  { user: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "in_progress" } }
);

// TTL index to automatically purge idempotency records after 24 hours
orderIdempotencySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const OrderIdempotency = mongoose.model("OrderIdempotency", orderIdempotencySchema);

export default OrderIdempotency;
