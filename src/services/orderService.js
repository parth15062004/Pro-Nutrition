/**
 * Order Service
 *
 * Communicates with the ProNutrition Express backend Order API (/api/v1/orders).
 * Supports authenticated Cash on Delivery (COD) order placement, order lookup,
 * cancellation, and order history via server-side sessions and CSRF protection.
 *
 * All pricing, delivery fees, taxes, and inventory deductions are authoritative on the server.
 */

import { ensureCsrfToken, getCsrfToken } from "./authService.js";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

/**
 * Parses JSON error responses into human-readable Error instances with HTTP status.
 */
async function parseErrorResponse(response) {
  let errorMessage = `Order request failed with status ${response.status}`;
  try {
    const data = await response.json();
    if (data.message && typeof data.message === "string") {
      errorMessage = data.message;
    } else if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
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
 * Sends a state-changing order request with CSRF token and credentials: "include".
 * Retries once automatically on 403 CSRF mismatch.
 */
async function requestOrdersWithCsrf(endpoint, options = {}, isRetry = false) {
  const token = await ensureCsrfToken();
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-csrf-token": token,
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}/orders${endpoint}`, {
    ...options,
    credentials: "include",
    headers
  });

  if (!response.ok) {
    if (response.status === 403 && !isRetry) {
      try {
        const freshToken = await getCsrfToken();
        if (freshToken) {
          return await requestOrdersWithCsrf(endpoint, options, true);
        }
      } catch {
        // Fall through
      }
    }
    throw await parseErrorResponse(response);
  }

  return await response.json();
}

/**
 * Creates a new Cash on Delivery order from the customer's authenticated cart.
 *
 * @param {Object} params
 * @param {Object} params.shippingAddress - Validated shipping address details
 * @param {string} params.idempotencyKey - Stable per-checkout UUID idempotency key
 * @returns {Promise<Object>} Backend order envelope { success: true, order: Object }
 */
export async function createOrder({ shippingAddress, idempotencyKey }) {
  if (!idempotencyKey || typeof idempotencyKey !== "string" || !idempotencyKey.trim()) {
    throw new Error("Idempotency key is required for order creation");
  }

  const cleanKey = idempotencyKey.trim();

  return await requestOrdersWithCsrf("", {
    method: "POST",
    headers: {
      "x-idempotency-key": cleanKey
    },
    body: JSON.stringify({
      shippingAddress,
      idempotencyKey: cleanKey
    })
  });
}

/**
 * Lists the authenticated customer's past orders in descending chronological order.
 *
 * @returns {Promise<Object>} { success: true, count: number, orders: Array }
 */
export async function getMyOrders() {
  const response = await fetch(`${API_BASE_URL}/orders/me`, {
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
 * Retrieves details for a specific order by orderNumber.
 *
 * @param {string} orderNumber
 * @returns {Promise<Object>} { success: true, order: Object }
 */
export async function getOrderDetails(orderNumber) {
  if (!orderNumber || typeof orderNumber !== "string") {
    throw new Error("Valid order number is required");
  }

  const response = await fetch(`${API_BASE_URL}/orders/${encodeURIComponent(orderNumber.trim())}`, {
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
 * Cancels a placed or processing order and restores inventory.
 *
 * @param {string} orderNumber
 * @returns {Promise<Object>} { success: true, message: string, order: Object }
 */
export async function cancelOrder(orderNumber) {
  if (!orderNumber || typeof orderNumber !== "string") {
    throw new Error("Valid order number is required");
  }

  return await requestOrdersWithCsrf(`/${encodeURIComponent(orderNumber.trim())}/cancel`, {
    method: "PATCH"
  });
}
