/**
 * Review Service
 *
 * Communicates with the ProNutrition Express backend Reviews API under /api/v1/products/:slug/reviews.
 * Supports public review retrieval, aggregate statistics, eligibility checks for verified purchases,
 * and authenticated CRUD operations (create, edit, delete own review) protected by CSRF and session cookies.
 */

import { ensureCsrfToken, getCsrfToken } from "./authService.js";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

/**
 * Parses JSON error responses into human-readable Error instances with HTTP status.
 */
async function parseErrorResponse(response) {
  let errorMessage = `Review request failed with status ${response.status}`;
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
 * Sends a state-changing review request with CSRF token and credentials: "include".
 * Automatically refreshes CSRF token once on 403 response.
 */
async function requestWithCsrf(url, options = {}, isRetry = false) {
  const token = await ensureCsrfToken();
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-csrf-token": token,
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers
  });

  if (!response.ok) {
    if (response.status === 403 && !isRetry) {
      try {
        const freshToken = await getCsrfToken();
        if (freshToken) {
          headers["x-csrf-token"] = freshToken;
          return requestWithCsrf(url, { ...options, headers }, true);
        }
      } catch {
        // Fall through to error parser
      }
    }
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Fetch public reviews and rating statistics for a product by slug
 *
 * @param {string} slug - Product slug
 * @param {Object} [params] - Query options (page, limit, sort)
 * @returns {Promise<{success: boolean, stats: Object, reviews: Array, pagination: Object}>}
 */
export async function getProductReviews(slug, { page = 1, limit = 5, sort = "newest" } = {}) {
  const queryParams = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sort
  });

  const response = await fetch(
    `${API_BASE_URL}/products/${encodeURIComponent(slug)}/reviews?${queryParams.toString()}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "include"
    }
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Check if current user is eligible to review the product
 *
 * @param {string} slug - Product slug
 * @returns {Promise<{success: boolean, eligible: boolean, hasExistingReview: boolean, existingReview: Object|null}>}
 */
export async function getReviewEligibility(slug) {
  const response = await fetch(
    `${API_BASE_URL}/products/${encodeURIComponent(slug)}/reviews/eligibility`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "include"
    }
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Create a new verified review for a product
 *
 * @param {string} slug - Product slug
 * @param {{ rating: number, title?: string, comment: string }} reviewData
 * @returns {Promise<{success: boolean, message: string, review: Object, stats: Object}>}
 */
export async function createReview(slug, reviewData) {
  return requestWithCsrf(
    `${API_BASE_URL}/products/${encodeURIComponent(slug)}/reviews`,
    {
      method: "POST",
      body: JSON.stringify(reviewData)
    }
  );
}

/**
 * Update the customer's existing review
 *
 * @param {string} slug - Product slug
 * @param {{ rating?: number, title?: string, comment?: string }} reviewData
 * @param {string} [reviewId] - Optional explicit review ID
 * @returns {Promise<{success: boolean, message: string, review: Object, stats: Object}>}
 */
export async function updateReview(slug, reviewData, reviewId) {
  const endpoint = reviewId
    ? `${API_BASE_URL}/products/${encodeURIComponent(slug)}/reviews/${encodeURIComponent(reviewId)}`
    : `${API_BASE_URL}/products/${encodeURIComponent(slug)}/reviews`;

  return requestWithCsrf(endpoint, {
    method: "PATCH",
    body: JSON.stringify(reviewData)
  });
}

/**
 * Delete the customer's existing review
 *
 * @param {string} slug - Product slug
 * @param {string} [reviewId] - Optional explicit review ID
 * @returns {Promise<{success: boolean, message: string, stats: Object}>}
 */
export async function deleteReview(slug, reviewId) {
  const endpoint = reviewId
    ? `${API_BASE_URL}/products/${encodeURIComponent(slug)}/reviews/${encodeURIComponent(reviewId)}`
    : `${API_BASE_URL}/products/${encodeURIComponent(slug)}/reviews`;

  return requestWithCsrf(endpoint, {
    method: "DELETE"
  });
}
