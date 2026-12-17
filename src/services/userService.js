/**
 * User Service
 *
 * Communicates with the ProNutrition Express backend User API (/api/v1/user).
 * Supports customer profile retrieval and updates, as well as saved shipping address
 * management (CRUD and setting default address) with CSRF protection and session cookies.
 */

import { ensureCsrfToken, getCsrfToken } from "./authService.js";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

/**
 * Parses JSON error responses into human-readable Error instances.
 */
async function parseErrorResponse(response) {
  let errorMessage = `User request failed with status ${response.status}`;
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
 * State-changing request wrapper with CSRF verification and retry.
 */
async function requestUserWithCsrf(endpoint, options = {}, isRetry = false) {
  const token = await ensureCsrfToken();
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-csrf-token": token,
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}/user${endpoint}`, {
    ...options,
    credentials: "include",
    headers
  });

  if (!response.ok) {
    if (response.status === 403 && !isRetry) {
      try {
        const freshToken = await getCsrfToken();
        if (freshToken) {
          return await requestUserWithCsrf(endpoint, options, true);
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
 * Retrieves authenticated customer profile.
 * @returns {Promise<Object>} { success: true, user: Object }
 */
export async function getProfile() {
  const response = await fetch(`${API_BASE_URL}/user/profile`, {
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
 * Updates allowed customer profile fields (name, mobile).
 * @param {Object} data - { name, mobile }
 * @returns {Promise<Object>} { success: true, message: string, user: Object }
 */
export async function updateProfile(data) {
  return await requestUserWithCsrf("/profile", {
    method: "PATCH",
    body: JSON.stringify(data)
  });
}

/**
 * Retrieves saved addresses for authenticated customer.
 * @returns {Promise<Object>} { success: true, count: number, addresses: Array }
 */
export async function getAddresses() {
  const response = await fetch(`${API_BASE_URL}/user/addresses`, {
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
 * Adds a new shipping address.
 * @param {Object} addressData - { name, phone, street, city, state, pincode, country, isDefault }
 * @returns {Promise<Object>} { success: true, message: string, address: Object, addresses: Array }
 */
export async function addAddress(addressData) {
  return await requestUserWithCsrf("/addresses", {
    method: "POST",
    body: JSON.stringify(addressData)
  });
}

/**
 * Updates an existing shipping address.
 * @param {string} addressId
 * @param {Object} addressData
 * @returns {Promise<Object>} { success: true, message: string, address: Object, addresses: Array }
 */
export async function updateAddress(addressId, addressData) {
  if (!addressId) throw new Error("Address ID is required");
  return await requestUserWithCsrf(`/addresses/${encodeURIComponent(addressId)}`, {
    method: "PATCH",
    body: JSON.stringify(addressData)
  });
}

/**
 * Deletes a shipping address.
 * @param {string} addressId
 * @returns {Promise<Object>} { success: true, message: string, addresses: Array }
 */
export async function deleteAddress(addressId) {
  if (!addressId) throw new Error("Address ID is required");
  return await requestUserWithCsrf(`/addresses/${encodeURIComponent(addressId)}`, {
    method: "DELETE"
  });
}

/**
 * Sets an address as default.
 * @param {string} addressId
 * @returns {Promise<Object>} { success: true, message: string, addresses: Array }
 */
export async function setDefaultAddress(addressId) {
  if (!addressId) throw new Error("Address ID is required");
  return await requestUserWithCsrf(`/addresses/${encodeURIComponent(addressId)}/default`, {
    method: "PATCH"
  });
}
