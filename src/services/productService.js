/**
 * Product Service
 * Communicates with the ProNutrition Express backend REST API (/api/v1/products).
 * Serves as the authoritative client layer for catalog data stored in MongoDB.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

/**
 * Fetch all active products with optional query filtering/sorting.
 * @param {Object} [params] - Optional query parameters
 * @param {string} [params.category] - Category filter
 * @param {string} [params.search] - Search query
 * @param {string} [params.sort] - Sort option (featured, price-asc, price-desc, rating)
 * @returns {Promise<Array>} Array of product objects
 */
export async function fetchProducts(params = {}) {
  const query = new URLSearchParams();

  if (params.category && params.category !== "all") {
    query.set("category", params.category);
  }
  if (params.search && params.search.trim() !== "") {
    query.set("search", params.search.trim());
  }
  if (params.sort) {
    query.set("sort", params.sort);
  }

  const queryString = query.toString();
  const url = `${API_BASE_URL}/products${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Accept": "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch products: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.success || !Array.isArray(data.products)) {
    throw new Error(data.message || "Invalid product response from server");
  }

  return data.products;
}

/**
 * Fetch a single active product by its unique slug.
 * @param {string} slug - Product slug (e.g. 'whey-protein-chocolate')
 * @returns {Promise<Object>} Product object
 */
export async function fetchProductBySlug(slug) {
  if (!slug) {
    throw new Error("Product slug is required");
  }

  const url = `${API_BASE_URL}/products/${encodeURIComponent(slug.trim())}`;
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Accept": "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch product '${slug}': ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.success || !data.product) {
    throw new Error(data.message || "Product not found");
  }

  return data.product;
}
