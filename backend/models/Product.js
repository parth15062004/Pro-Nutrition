import mongoose from "mongoose";

const productVariantSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    flavor: {
      type: String,
      required: true,
      trim: true
    },
    size: {
      type: String,
      default: "Standard",
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    oldPrice: {
      type: Number,
      min: 0
    },
    stock: {
      type: Number,
      default: 50,
      min: 0
    }
  },
  { _id: true }
);

const productVisualSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["tub", "jar", "bottle"],
      default: "tub",
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    subtitle: {
      type: String,
      required: true,
      trim: true
    },
    flavor: {
      type: String,
      required: true,
      trim: true
    },
    accent: {
      type: String,
      default: "#1F5A46",
      trim: true
    },
    theme: {
      type: String,
      enum: ["charcoal", "slate", "platinum"],
      default: "charcoal",
      required: true
    }
  },
  { _id: false }
);

const nutritionFactsSchema = new mongoose.Schema(
  {
    servingSize: {
      type: String,
      trim: true
    },
    servingsPerContainer: {
      type: Number,
      min: 0
    },
    calories: {
      type: Number,
      min: 0
    },
    protein: {
      type: String,
      trim: true
    },
    bcaa: {
      type: String,
      trim: true
    },
    sugar: {
      type: String,
      trim: true
    },
    carbohydrates: {
      type: String,
      trim: true
    },
    fat: {
      type: String,
      trim: true
    }
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    // Identifiers
    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },

    // Core
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: ["protein", "creatine", "performance", "mass-gainer", "plant-protein", "vitamins"],
      index: true
    },
    categoryLabel: {
      type: String,
      required: [true, "Category label is required"],
      trim: true
    },
    flavor: {
      type: String,
      required: [true, "Flavor is required"],
      trim: true
    },
    availableFlavors: {
      type: [String],
      default: []
    },
    tagline: {
      type: String,
      required: [true, "Tagline is required"],
      trim: true
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true
    },

    // Pricing & Inventory (inStock derived at runtime from stock > 0, NOT stored)
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"]
    },
    oldPrice: {
      type: Number,
      min: [0, "Old price cannot be negative"]
    },
    stock: {
      type: Number,
      default: 50,
      min: [0, "Stock cannot be negative"]
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    bestseller: {
      type: Boolean,
      default: false,
      index: true
    },

    // Social Proof
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: 0
    },

    // Frontend-compatible specifications
    servingSize: {
      type: String,
      required: [true, "Serving size is required"],
      trim: true
    },
    servingsPerContainer: {
      type: Number,
      required: [true, "Servings per container is required"],
      min: 1
    },
    proteinPerServing: {
      type: String,
      required: [true, "Protein per serving is required"],
      trim: true
    },
    bcaaPerServing: {
      type: String,
      default: "0g",
      trim: true
    },
    sugarPerServing: {
      type: String,
      default: "0g Added",
      trim: true
    },

    // Visual Packaging Renderer
    visual: {
      type: productVisualSchema,
      required: [true, "Visual configuration is required"]
    },

    // E-commerce extensions
    images: {
      type: [String],
      default: []
    },
    thumbnail: {
      type: String,
      trim: true
    },
    ingredients: {
      type: [String],
      default: []
    },
    nutritionFacts: {
      type: nutritionFactsSchema,
      default: () => ({})
    },
    variants: {
      type: [productVariantSchema],
      default: []
    },
    tags: {
      type: [String],
      default: [],
      index: true
    }
  },
  {
    id: false,
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual `id` ensuring `product.id` returns the slug as expected by frontend components
productSchema.virtual("id").get(function () {
  return this.slug;
});

const Product = mongoose.model("Product", productSchema);

export default Product;
