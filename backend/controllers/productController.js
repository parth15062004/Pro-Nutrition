import Product from "../models/Product.js";
import Review from "../models/Review.js";

/**
 * @desc    Fetch active products with optional category, search, and sort filters
 * @route   GET /api/v1/products
 * @access  Public
 */
export const getProducts = async (req, res, next) => {
  try {
    const { category, search, sort } = req.query;

    // Filter only active products
    const query = { isActive: true };

    // 1. Optional Category Filter
    if (category && category.trim() !== "" && category.trim().toLowerCase() !== "all") {
      query.category = category.trim().toLowerCase();
    }

    // 2. Optional Search Filter
    // Matches: name, flavor, categoryLabel, tagline, description (matching frontend behavior)
    if (search && search.trim() !== "") {
      const sanitized = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = new RegExp(sanitized, "i");
      query.$or = [
        { name: searchRegex },
        { flavor: searchRegex },
        { categoryLabel: searchRegex },
        { tagline: searchRegex },
        { description: searchRegex }
      ];
    }

    // 3. Optional Sort Filter
    // Supported: featured, price-asc, price-desc, rating
    let sortOption = { bestseller: -1, _id: 1 }; // Default: featured (bestsellers first)
    if (sort === "price-asc") {
      sortOption = { price: 1 };
    } else if (sort === "price-desc") {
      sortOption = { price: -1 };
    } else if (sort === "rating") {
      sortOption = { rating: -1 };
    }

    // Fetch review statistics derived from the Review collection
    const reviewStats = await Review.aggregate([
      {
        $group: {
          _id: "$product",
          count: { $sum: 1 },
          avgRating: { $avg: "$rating" }
        }
      }
    ]);
    const statsMap = new Map();
    reviewStats.forEach((s) => {
      statsMap.set(s._id.toString(), {
        count: s.count,
        rating: Number(s.avgRating.toFixed(1))
      });
    });

    const products = await Product.find(query).sort(sortOption);

    // Format products with derived inStock flag and dynamic review stats
    const formattedProducts = products.map((prod) => {
      const doc = prod.toJSON();
      const stats = statsMap.get(prod._id.toString()) || { count: 0, rating: 0 };
      return {
        ...doc,
        rating: stats.rating,
        reviewsCount: stats.count,
        inStock: (doc.stock ?? 0) > 0
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedProducts.length,
      products: formattedProducts
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Fetch single active product by slug
 * @route   GET /api/v1/products/:slug
 * @access  Public
 */
export const getProductBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const product = await Product.findOne({ slug: slug.trim(), isActive: true });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    const reviews = await Review.find({ product: product._id });
    const count = reviews.length;
    let avg = 0;
    if (count > 0) {
      const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
      avg = Number((sum / count).toFixed(1));
    }

    const doc = product.toJSON();
    const formattedProduct = {
      ...doc,
      rating: avg,
      reviewsCount: count,
      inStock: (doc.stock ?? 0) > 0
    };

    return res.status(200).json({
      success: true,
      product: formattedProduct
    });
  } catch (error) {
    next(error);
  }
};
