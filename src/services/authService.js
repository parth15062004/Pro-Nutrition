/**
 * Authentication Service
 * Communicates with the ProNutrition Express backend authentication API (/api/v1/auth).
 * 
 * Uses secure JWT-based authentication:
 * - Access token: signed JWT in HttpOnly cookie (`pronutrition.access`, 15m lifetime)
 * - Refresh token: cryptographically random hex in HttpOnly cookie (`pronutrition.refresh`, 7d lifetime)
 * - Synchronizer CSRF tokens via `x-csrf-token` header and readable `XSRF-TOKEN` cookie.
 * - Zero token leakage: no tokens, secrets, passwords, or OTPs in localStorage or sessionStorage.
 * - Automatic silent refresh on access token expiration with deduplicated concurrency mutex.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

// In-memory cache for the CSRF token
let _cachedCsrfToken = null;

// Concurrency mutex for silent token refresh
let _refreshPromise = null;

/**
 * Reads the XSRF-TOKEN cookie value from document.cookie if available
 * @returns {string|null}
 */
export function getCookieCsrfToken() {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Gets the current in-memory or cookie-backed CSRF token
 * @returns {string|null}
 */
export function getActiveCsrfToken() {
  return _cachedCsrfToken || getCookieCsrfToken();
}

/**
 * Sets the active in-memory CSRF token
 * @param {string|null} token
 */
export function setActiveCsrfToken(token) {
  if (token && typeof token === "string") {
    _cachedCsrfToken = token.trim();
  } else {
    _cachedCsrfToken = null;
  }
}

/**
 * Helper to parse backend error responses and extract actionable human-readable messages.
 * @param {Response} response
 * @returns {Promise<Error>}
 */
async function parseErrorResponse(response) {
  let errorMessage = `Request failed with status ${response.status}`;
  try {
    const data = await response.json();
    if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
      errorMessage = data.errors.join(". ");
    } else if (data.message && typeof data.message === "string") {
      errorMessage = data.message;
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
 * Fetch or refresh CSRF token from the backend
 * @returns {Promise<string>}
 */
export async function getCsrfToken() {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/csrf-token`, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json"
      }
    });

    if (!response.ok) {
      throw await parseErrorResponse(response);
    }

    const data = await response.json();
    const token = data.csrfToken || getCookieCsrfToken();
    setActiveCsrfToken(token);
    return token;
  } catch (err) {
    // If network failure, attempt fallback to existing readable cookie
    const cookieToken = getCookieCsrfToken();
    if (cookieToken) {
      setActiveCsrfToken(cookieToken);
      return cookieToken;
    }
    throw err;
  }
}

/**
 * Ensures a valid CSRF token is available before state-changing requests
 * @returns {Promise<string>}
 */
export async function ensureCsrfToken() {
  const currentToken = getActiveCsrfToken();
  if (currentToken) {
    return currentToken;
  }
  return await getCsrfToken();
}

/**
 * Perform silent token refresh using the HttpOnly refresh token cookie.
 * Deduplicates concurrent refresh attempts using an in-flight promise mutex.
 * @returns {Promise<{ success: boolean, user?: Object } | null>}
 */
export async function refreshToken() {
  if (_refreshPromise) {
    return _refreshPromise;
  }

  _refreshPromise = (async () => {
    try {
      const csrfToken = await ensureCsrfToken().catch(() => null);
      const headers = {
        Accept: "application/json"
      };
      if (csrfToken) {
        headers["x-csrf-token"] = csrfToken;
      }

      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      if (data.csrfToken) {
        setActiveCsrfToken(data.csrfToken);
      }
      return data;
    } catch {
      return null;
    } finally {
      _refreshPromise = null;
    }
  })();

  return _refreshPromise;
}

/**
 * Generic wrapper for state-changing requests that require CSRF token
 * Automatically handles:
 * - 403 CSRF mismatch (re-acquires CSRF token and retries once)
 * - 401 Access token expiration (performs silent token refresh and retries once)
 */
async function requestWithCsrf(url, options = {}, { isCsrfRetry = false, isAuthRetry = false } = {}) {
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
    // 1. If access token expired (401), attempt silent refresh and replay request once
    if (response.status === 401 && !isAuthRetry && !url.includes("/auth/login") && !url.includes("/auth/register") && !url.includes("/auth/refresh")) {
      const refreshed = await refreshToken();
      if (refreshed) {
        return await requestWithCsrf(url, options, { isCsrfRetry, isAuthRetry: true });
      }
    }

    // 2. If CSRF rejected (403), re-acquire token and retry once
    if (response.status === 403 && !isCsrfRetry) {
      try {
        const freshToken = await getCsrfToken();
        if (freshToken) {
          return await requestWithCsrf(url, options, { isCsrfRetry: true, isAuthRetry });
        }
      } catch {
        // Fall through to error parser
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
 * Register a new user
 * @param {Object} payload - { name, email, password, mobile, address }
 * @returns {Promise<{ success: boolean, message: string, user: Object }>}
 */
export async function register(payload) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  if (data.csrfToken) {
    setActiveCsrfToken(data.csrfToken);
  }
  return data;
}

/**
 * Log in with existing credentials
 * @param {Object} credentials - { email, password }
 * @returns {Promise<{ success: boolean, message: string, user: Object }>}
 */
export async function login(credentials) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify(credentials)
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  if (data.csrfToken) {
    setActiveCsrfToken(data.csrfToken);
  }
  return data;
}

/**
 * Get current authenticated user profile
 * Automatically performs silent refresh if access token expired.
 * @param {boolean} isRetry
 * @returns {Promise<Object|null>} Safe user object or null if guest
 */
export async function getMe(isRetry = false) {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json"
    }
  });

  if (response.status === 401) {
    // If access token expired, attempt silent token refresh once
    if (!isRetry) {
      const refreshed = await refreshToken();
      if (refreshed) {
        return await getMe(true);
      }
    }
    // Normal unauthenticated guest state
    return null;
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  if (data.csrfToken) {
    setActiveCsrfToken(data.csrfToken);
  }
  return data.user || null;
}

/**
 * Log out and revoke credentials on server
 * @returns {Promise<{ success: boolean, message: string }>}
 */
export async function logout() {
  const result = await requestWithCsrf(`${API_BASE_URL}/auth/logout`, {
    method: "POST"
  });
  setActiveCsrfToken(null);
  return result;
}

/**
 * Log out from all devices, revoking all active refresh tokens and bumping tokenVersion
 * @returns {Promise<{ success: boolean, message: string }>}
 */
export async function logoutAll() {
  const result = await requestWithCsrf(`${API_BASE_URL}/auth/logout-all`, {
    method: "POST"
  });
  setActiveCsrfToken(null);
  return result;
}

/**
 * Update authenticated user profile
 * @param {Object} profile - { name, mobile, address }
 * @returns {Promise<{ success: boolean, message: string, user: Object }>}
 */
export async function updateProfile(profile) {
  return await requestWithCsrf(`${API_BASE_URL}/auth/profile`, {
    method: "PATCH",
    body: JSON.stringify(profile)
  });
}

/**
 * Request password recovery verification code
 * @param {string} email
 * @returns {Promise<{ success: boolean, message: string }>}
 */
export async function forgotPassword(email) {
  const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({ email: email.trim().toLowerCase() })
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return await response.json();
}

/**
 * Verify 6-digit OTP for password reset
 * (Requires CSRF protection in backend)
 * @param {string} email
 * @param {string} otp
 * @returns {Promise<{ success: boolean, message: string }>}
 */
export async function verifyOtp(email, otp) {
  return await requestWithCsrf(`${API_BASE_URL}/auth/verify-otp`, {
    method: "POST",
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      otp: otp.trim()
    })
  });
}

/**
 * Reset password following OTP verification
 * (Requires CSRF protection in backend)
 * @param {string} email
 * @param {string} newPassword
 * @returns {Promise<{ success: boolean, message: string }>}
 */
export async function resetPassword(email, newPassword) {
  return await requestWithCsrf(`${API_BASE_URL}/auth/reset-password`, {
    method: "POST",
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      newPassword
    })
  });
}
