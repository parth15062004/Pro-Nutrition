import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"]
    },
    productSlug: {
      type: String,
      required: [true, "Product slug is required"],
      trim: true
    },
    name: {
      type: String,
      required: [true, "Product name at purchase time is required"],
      trim: true
    },
    variantSku: {
      type: String,
      required: [true, "Variant SKU is required"],
      trim: true,
      uppercase: true
    },
    flavor: {
      type: String,
      required: [true, "Flavor is required"],
      trim: true
    },
    size: {
      type: String,
      default: "Standard",
      trim: true
    },
    price: {
      type: Number,
      required: [true, "Unit price at purchase time is required"],
      min: [0, "Unit price cannot be negative"]
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer"
      }
    },
    lineTotal: {
      type: Number,
      required: [true, "Line total is required"],
      min: [0, "Line total cannot be negative"]
    },
    visual: {
      type: Object,
      default: null
    },
    thumbnail: {
      type: String,
      default: null
    }
  },
  { _id: true }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Recipient name is required"],
      trim: true
    },
    phone: {
      type: String,
      required: [true, "Contact phone number is required"],
      trim: true
    },
    street: {
      type: String,
      required: [true, "Street address is required"],
      trim: true
    },
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true
    },
    pincode: {
      type: String,
      required: [true, "Pincode is required"],
      trim: true
    },
    country: {
      type: String,
      default: "India",
      trim: true
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true
    },
    orderNumber: {
      type: String,
      required: [true, "Order number is required"],
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    items: {
      type: [orderItemSchema],
      required: [true, "Order must contain at least one item"],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "Order items cannot be empty"
      }
    },
    shippingAddress: {
      type: shippingAddressSchema,
      required: [true, "Shipping address is required"]
    },
    currency: {
      type: String,
      default: "INR",
      immutable: true
    },
    subtotal: {
      type: Number,
      required: [true, "Subtotal is required"],
      min: [0, "Subtotal cannot be negative"]
    },
    shippingFee: {
      type: Number,
      required: [true, "Shipping fee is required"],
      min: [0, "Shipping fee cannot be negative"],
      default: 0
    },
    tax: {
      type: Number,
      required: [true, "Tax is required"],
      min: [0, "Tax cannot be negative"],
      default: 0
    },
    total: {
      type: Number,
      required: [true, "Total payable amount is required"],
      min: [0, "Total cannot be negative"]
    },
    paymentMethod: {
      type: String,
      enum: ["COD"],
      default: "COD",
      required: [true, "Payment method is required"]
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid"],
      default: "unpaid",
      required: [true, "Payment status is required"]
    },
    status: {
      type: String,
      enum: ["placed", "processing", "shipped", "delivered", "cancelled"],
      default: "placed",
      index: true
    },
    idempotencyKey: {
      type: String,
      required: [true, "Idempotency key is required"],
      trim: true,
      index: true
    },
    payloadHash: {
      type: String,
      required: [true, "Payload hash is required"],
      trim: true
    },
    cancelledAt: {
      type: Date,
      default: null
    },
    deliveredAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Compound index for user + idempotencyKey to prevent duplicate order placements
orderSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true });

const Order = mongoose.model("Order", orderSchema);

export default Order;
