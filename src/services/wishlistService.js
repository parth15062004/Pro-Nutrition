/**
 * Wishlist Service
 *
 * Communicates with the ProNutrition Express backend Wishlist API (/api/v1/wishlist).
 * Supports authenticated persistent wishlists via server-side sessions and CSRF protection,
 * and provides client-side guest wishlist persistence via localStorage.
 */

import { ensureCsrfToken, getCsrfToken, setActiveCsrfToken } from "./authService.js";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
export const GUEST_WISHLIST_STORAGE_KEY = "pronutrition_guest_wishlist_v1";

/**
 * Parses JSON error responses into human-readable Error instances.
 */
async function parseErrorResponse(response) {
  let errorMessage = `Wishlist request failed with status ${response.status}`;
  try {
    const data = await response.json();
    if (data.message && typeof data.message === "string") {
      errorMessage = data.message;
    } else if (data.errors && Array.isArray(data.errors)) {
      errorMessage = data.errors.join(". ");
    }
  } catch {
    if (response.statusText) {
      errorMessage = `${response.status}: ${response.statusText}`;
    }
  }
  const error = new Error(errorMessage);
  error.status = response.status;
  return error;
}

/**
 * Sends a state-changing wishlist mutation with CSRF token and credentials: "include".
 * Retries once automatically on 403 CSRF mismatch.
 */
async function requestWishlistWithCsrf(endpoint, options = {}, isRetry = false) {
  const token = await ensureCsrfToken();
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-csrf-token": token,
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}/wishlist${endpoint}`, {
    ...options,
    credentials: "include",
    headers
  });

  if (!response.ok) {
    if (response.status === 403 && !isRetry) {
      try {
        const freshToken = await getCsrfToken();
        if (freshToken) {
          return await requestWishlistWithCsrf(endpoint, options, true);
        }
      } catch {
        // Fall through
      }
    }
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  if (data.csrfToken) {
    setActiveCsrfToken(data.csrfToken);
  }
  return data;
}

/**
 * Fetches the authenticated user's wishlist from MongoDB.
 * @returns {Promise<{ success: boolean, wishlist: { items: Array, totalCount: number } }>}
 */
export async function fetchWishlist() {
  const response = await fetch(`${API_BASE_URL}/wishlist`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return await response.json();
}

/**
 * Adds a product to the authenticated user's server wishlist.
 * @param {string} productSlug
 * @returns {Promise<Object>}
 */
export async function addToWishlist(productSlug) {
  return await requestWishlistWithCsrf("/items", {
    method: "POST",
    body: JSON.stringify({ productSlug })
  });
}

/**
 * Removes a product from the authenticated user's server wishlist.
 * @param {string} productSlug
 * @returns {Promise<Object>}
 */
export async function removeFromWishlist(productSlug) {
  return await requestWishlistWithCsrf("/items", {
    method: "DELETE",
    body: JSON.stringify({ productSlug })
  });
}

/**
 * Idempotently merges guest wishlist product slugs into the authenticated user's server wishlist.
 * @param {Array<string>} productSlugs
 * @returns {Promise<Object>}
 */
export async function mergeWishlist(productSlugs) {
  return await requestWishlistWithCsrf("/merge", {
    method: "POST",
    body: JSON.stringify({ productSlugs })
  });
}

// ==========================================
// Guest Wishlist LocalStorage Utilities
// ==========================================

/**
 * Loads and validates guest wishlist slugs from localStorage.
 * Backward-compatible: safely reads string arrays, object arrays [{ productSlug }],
 * and envelope formats { productSlugs: [...] }.
 *
 * @returns {Array<string>} Array of unique, normalized product slugs
 */
export function loadGuestWishlist() {
  if (typeof window === "undefined" || !window.localStorage) {
    return [];
  }

  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    const rawItems = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.productSlugs)
      ? parsed.productSlugs
      : Array.isArray(parsed?.items)
      ? parsed.items
      : [];

    const slugs = [];
    for (const item of rawItems) {
      const slug = typeof item === "string" ? item : item?.productSlug || item?.slug || item?.id;
      if (typeof slug === "string" && slug.trim()) {
        const clean = slug.trim().toLowerCase();
        if (!slugs.includes(clean)) {
          slugs.push(clean);
        }
      }
    }

    return slugs;
  } catch (err) {
    console.warn("Failed to parse guest wishlist from localStorage, resetting:", err);
    return [];
  }
}

/**
 * Persists guest wishlist slugs to localStorage.
 *
 * @param {Array<string>} slugs
 */
export function saveGuestWishlist(slugs) {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }

  try {
    if (!Array.isArray(slugs) || slugs.length === 0) {
      localStorage.removeItem(GUEST_WISHLIST_STORAGE_KEY);
    } else {
      const cleanUnique = Array.from(
        new Set(
          slugs
            .filter((s) => typeof s === "string" && s.trim())
            .map((s) => s.trim().toLowerCase())
        )
      );

      if (cleanUnique.length === 0) {
        localStorage.removeItem(GUEST_WISHLIST_STORAGE_KEY);
      } else {
        localStorage.setItem(GUEST_WISHLIST_STORAGE_KEY, JSON.stringify(cleanUnique));
      }
    }
  } catch (err) {
    console.warn("Failed to save guest wishlist to localStorage:", err);
  }
}

/**
 * Clears the guest wishlist from localStorage.
 */
export function clearGuestWishlist() {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      localStorage.removeItem(GUEST_WISHLIST_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Hydrates guest wishlist slugs against the live catalog products.
 * Guarantees that inactive or deleted products are excluded, and accurate catalog metadata is used.
 *
 * @param {Array<string>} guestSlugs
 * @param {Array<Object>} catalogProducts
 * @returns {Array<Object>} Hydrated product objects
 */
export function hydrateGuestWishlist(guestSlugs, catalogProducts = []) {
  if (!Array.isArray(guestSlugs) || guestSlugs.length === 0) {
    return [];
  }

  const slugSet = new Set(guestSlugs.map((s) => (typeof s === "string" ? s.toLowerCase() : s)));
  const hydrated = [];

  for (const product of catalogProducts) {
    const slug = (product.slug || product.id || "").toLowerCase();
    if (slug && slugSet.has(slug) && product.isActive !== false) {
      hydrated.push({
        id: product.slug || product.id,
        slug: product.slug || product.id,
        name: product.name,
        category: product.category,
        categoryLabel: product.categoryLabel,
        flavor: product.flavor,
        availableFlavors: product.availableFlavors || [product.flavor],
        price: product.price,
        oldPrice: product.oldPrice || null,
        rating: product.rating,
        reviewsCount: product.reviewsCount,
        bestseller: !!product.bestseller,
        tagline: product.tagline,
        visual: product.visual,
        stock: typeof product.stock === "number" ? product.stock : 0,
        inStock: typeof product.stock === "number" ? product.stock > 0 : true
      });
    }
  }

  return hydrated;
}
