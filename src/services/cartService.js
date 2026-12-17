/**
 * Shopping Cart Service
 *
 * Communicates with the ProNutrition Express backend Cart API (/api/v1/cart).
 * Supports authenticated persistent shopping carts via server-side sessions
 * and provides client-side guest cart persistence via localStorage.
 */

import { ensureCsrfToken, getCsrfToken, setActiveCsrfToken } from "./authService.js";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
export const GUEST_CART_STORAGE_KEY = "pronutrition_guest_cart_v1";

/**
 * Parses JSON error responses into human-readable Error instances.
 */
async function parseErrorResponse(response) {
  let errorMessage = `Cart request failed with status ${response.status}`;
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
 * Sends a state-changing cart mutation with CSRF token and credentials: "include".
 * Retries once automatically on 403 CSRF mismatch.
 */
async function requestCartWithCsrf(endpoint, options = {}, isRetry = false) {
  const token = await ensureCsrfToken();
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-csrf-token": token,
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}/cart${endpoint}`, {
    ...options,
    credentials: "include",
    headers
  });

  if (!response.ok) {
    if (response.status === 403 && !isRetry) {
      try {
        const freshToken = await getCsrfToken();
        if (freshToken) {
          return await requestCartWithCsrf(endpoint, options, true);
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
 * Fetches the authenticated user's cart from MongoDB.
 * @returns {Promise<{ success: boolean, cart: { items: Array, totalQuantity: number, subtotal: number } }>}
 */
export async function fetchCart() {
  const response = await fetch(`${API_BASE_URL}/cart`, {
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
 * Adds an item variant to the authenticated cart.
 */
export async function addToCart(productSlug, variantSku, quantity = 1) {
  return await requestCartWithCsrf("/items", {
    method: "POST",
    body: JSON.stringify({ productSlug, variantSku, quantity })
  });
}

/**
 * Updates the quantity for an existing line item in the authenticated cart.
 */
export async function updateCartItemQuantity(productSlug, variantSku, quantity) {
  return await requestCartWithCsrf("/items", {
    method: "PATCH",
    body: JSON.stringify({ productSlug, variantSku, quantity })
  });
}

/**
 * Removes a specific product variant line item from the authenticated cart.
 */
export async function removeCartItem(productSlug, variantSku) {
  return await requestCartWithCsrf("/items", {
    method: "DELETE",
    body: JSON.stringify({ productSlug, variantSku })
  });
}

/**
 * Clears all items from the authenticated cart.
 */
export async function clearCart() {
  return await requestCartWithCsrf("", {
    method: "DELETE"
  });
}

/**
 * Idempotently merges guest cart items into the authenticated user's server cart.
 * Passes an idempotency key (mergeId) so retries return the authoritative cart
 * without duplicating or multiplying item quantities.
 *
 * @param {Array<{ productSlug: string, variantSku: string, quantity: number }>} items
 * @param {string|null} mergeId - Unique idempotency identifier for this logical merge operation
 */
export async function mergeCart(items, mergeId = null) {
  return await requestCartWithCsrf("/merge", {
    method: "POST",
    body: JSON.stringify({ items, mergeId })
  });
}

// ==========================================
// Guest Cart LocalStorage Utilities
// ==========================================

/**
 * Loads and validates guest cart items from localStorage.
 * Backward-compatible: safely reads both legacy array format [ ... ]
 * and newer envelope format { items: [ ... ], mergeId: "..." }.
 *
 * @returns {Array<{ productSlug: string, variantSku: string, flavor: string, quantity: number }>}
 */
export function loadGuestCart() {
  if (typeof window === "undefined" || !window.localStorage) {
    return [];
  }

  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    const rawItems = Array.isArray(parsed) ? parsed : parsed?.items;
    if (!Array.isArray(rawItems)) return [];

    // Filter and sanitize valid entries
    return rawItems.filter(
      (item) =>
        item &&
        typeof item.productSlug === "string" &&
        typeof item.variantSku === "string" &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
    );
  } catch (err) {
    console.warn("Failed to parse guest cart from localStorage, resetting:", err);
    return [];
  }
}

/**
 * Persists guest cart items and optional mergeId to localStorage.
 * When guest items are changed (item added, updated, or deleted), any stale mergeId is reset.
 */
export function saveGuestCart(items, mergeId = null) {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }

  try {
    if (!Array.isArray(items) || items.length === 0) {
      localStorage.removeItem(GUEST_CART_STORAGE_KEY);
    } else {
      localStorage.setItem(
        GUEST_CART_STORAGE_KEY,
        JSON.stringify({
          items,
          mergeId: typeof mergeId === "string" && mergeId.trim() ? mergeId.trim() : null
        })
      );
    }
  } catch (err) {
    console.warn("Failed to save guest cart to localStorage:", err);
  }
}

/**
 * Retrieves the pending guest cart merge operation, or creates a stable mergeId
 * and persists it to localStorage if one does not exist yet.
 * A retry or browser reload reuses this exact mergeId instead of generating a new one.
 *
 * @returns {{ items: Array, mergeId: string|null }}
 */
export function getOrCreatePendingMerge() {
  if (typeof window === "undefined" || !window.localStorage) {
    return { items: [], mergeId: null };
  }

  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return { items: [], mergeId: null };

    const parsed = JSON.parse(raw);
    const rawItems = Array.isArray(parsed) ? parsed : parsed?.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return { items: [], mergeId: null };
    }

    const validItems = rawItems.filter(
      (item) =>
        item &&
        typeof item.productSlug === "string" &&
        typeof item.variantSku === "string" &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
    );

    if (validItems.length === 0) {
      return { items: [], mergeId: null };
    }

    let mergeId =
      !Array.isArray(parsed) && typeof parsed.mergeId === "string" && parsed.mergeId.trim()
        ? parsed.mergeId.trim()
        : null;

    // If no stable mergeId is present, generate and persist one before dispatching HTTP
    if (!mergeId) {
      mergeId = `merge_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      localStorage.setItem(
        GUEST_CART_STORAGE_KEY,
        JSON.stringify({ items: validItems, mergeId })
      );
    }

    return { items: validItems, mergeId };
  } catch (err) {
    console.warn("Failed to resolve pending guest merge:", err);
    return { items: [], mergeId: null };
  }
}

/**
 * Clears the guest cart from localStorage.
 */
export function clearGuestCart() {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      localStorage.removeItem(GUEST_CART_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Hydrates guest line items with live catalog product data (prices, names, visuals, stock).
 * Derives accurate subtotal and totalQuantity without trusting stale localStorage prices.
 *
 * @param {Array} guestItems - Raw guest items from localStorage
 * @param {Array} catalogProducts - Live products loaded from the API
 * @returns {{ items: Array, totalQuantity: number, subtotal: number }}
 */
export function hydrateGuestCart(guestItems, catalogProducts = []) {
  if (!Array.isArray(guestItems) || guestItems.length === 0) {
    return { items: [], totalQuantity: 0, subtotal: 0 };
  }

  const items = [];

  for (const gItem of guestItems) {
    const product = catalogProducts.find(
      (p) => (p.slug || p.id) === gItem.productSlug && p.isActive !== false
    );

    if (!product) {
      // Skip discontinued/missing products
      continue;
    }

    const variant = Array.isArray(product.variants)
      ? product.variants.find((v) => v.sku === gItem.variantSku) ||
        product.variants.find((v) => v.flavor.toLowerCase() === (gItem.flavor || "").toLowerCase()) ||
        product.variants[0]
      : null;

    const variantSku = variant?.sku || gItem.variantSku || product.sku;
    const flavor = variant?.flavor || gItem.flavor || product.flavor;
    const size = variant?.size || "Standard";
    const price = typeof variant?.price === "number" ? variant.price : product.price;
    const oldPrice = typeof variant?.oldPrice === "number" ? variant.oldPrice : product.oldPrice || null;

    const effectiveStock = Math.min(
      typeof product.stock === "number" ? product.stock : 50,
      typeof variant?.stock === "number" ? variant.stock : 50
    );

    const safeQty = Math.min(Math.max(1, gItem.quantity), effectiveStock > 0 ? effectiveStock : 1);
    const lineTotal = price * safeQty;

    items.push({
      id: product.slug || product.id,
      slug: product.slug || product.id,
      name: product.name,
      flavor,
      variantSku,
      size,
      price,
      oldPrice,
      quantity: safeQty,
      stock: effectiveStock,
      inStock: effectiveStock > 0,
      lineTotal,
      visual: product.visual
    });
  }

  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);

  return { items, totalQuantity, subtotal };
}
