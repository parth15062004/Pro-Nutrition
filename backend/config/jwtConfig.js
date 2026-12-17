/**
 * JWT and Cookie Configuration
 * 
 * Centralizes authentication token lifetimes, cryptographic secrets,
 * startup validation, and synchronized cookie options across:
 * - Access Token (signed JWT, 15m default lifetime, pronutrition.access)
 * - Refresh Token (cryptographically random hex, 7d lifetime, pronutrition.refresh)
 * - CSRF Double-Submit Protection (signed HMAC token, 7d lifetime, XSRF-TOKEN)
 * - Password Reset Authorization (signed JWT, 15m lifetime, pronutrition.reset_auth)
 */

export const ACCESS_COOKIE_NAME = "pronutrition.access";
export const REFRESH_COOKIE_NAME = "pronutrition.refresh";
export const CSRF_COOKIE_NAME = "XSRF-TOKEN";
export const RESET_COOKIE_NAME = "pronutrition.reset_auth";

// Backward compatibility alias for tests or legacy callers
export const SESSION_COOKIE_NAME = ACCESS_COOKIE_NAME;

// Token Lifetimes in milliseconds
export const ACCESS_TOKEN_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutes
export const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const CSRF_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const RESET_TOKEN_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutes

// Cryptographic secrets
export const JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET ||
  process.env.SESSION_SECRET ||
  "pronutrition_secure_access_token_secret_fallback_key_2026_dev";

export const CSRF_SECRET =
  process.env.CSRF_SECRET ||
  process.env.SESSION_SECRET ||
  "pronutrition_secure_csrf_secret_fallback_key_2026_dev";

export const JWT_RESET_SECRET =
  process.env.JWT_RESET_SECRET ||
  process.env.SESSION_SECRET ||
  "pronutrition_secure_reset_secret_fallback_key_2026_dev";

export const isProduction = () => process.env.NODE_ENV === "production";

/**
 * Startup validation of cryptographic keys and configuration.
 * Enforces production readiness by throwing if secrets are insecure or missing in production.
 */
export const validateAuthConfig = () => {
  const isProd = isProduction();
  const insecureDefaults = [
    "pronutrition_secure_access_token_secret_fallback_key_2026_dev",
    "pronutrition_secure_csrf_secret_fallback_key_2026_dev",
    "pronutrition_secure_reset_secret_fallback_key_2026_dev",
    "pronutrition_development_secret_key_change_in_production"
  ];

  if (isProd) {
    if (!process.env.JWT_ACCESS_SECRET || insecureDefaults.includes(process.env.JWT_ACCESS_SECRET)) {
      throw new Error(
        "[Security Configuration Error] In production, JWT_ACCESS_SECRET must be explicitly set to a high-entropy secret (>= 32 chars)."
      );
    }
    if (process.env.JWT_ACCESS_SECRET.length < 32) {
      throw new Error(
        "[Security Configuration Error] JWT_ACCESS_SECRET must be at least 32 characters long."
      );
    }
    if (!process.env.CSRF_SECRET || insecureDefaults.includes(process.env.CSRF_SECRET)) {
      throw new Error(
        "[Security Configuration Error] In production, CSRF_SECRET must be explicitly set to a high-entropy secret (>= 32 chars)."
      );
    }
    if (process.env.CSRF_SECRET.length < 32) {
      throw new Error(
        "[Security Configuration Error] CSRF_SECRET must be at least 32 characters long."
      );
    }
  }
};

/**
 * Standard cookie options for the HttpOnly access token cookie (pronutrition.access)
 */
export const getAccessCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: "lax",
  path: "/",
  maxAge: ACCESS_TOKEN_MAX_AGE_MS
});

/**
 * Standard cookie options for the HttpOnly refresh token cookie (pronutrition.refresh)
 * Strictly scoped to /api/v1/auth path so it is never transmitted on other routes.
 */
export const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: REFRESH_TOKEN_MAX_AGE_MS
});

/**
 * Standard cookie options for the client-readable CSRF token cookie (XSRF-TOKEN)
 * httpOnly is explicitly false so the browser client JavaScript can read the value
 * and send it back via the x-csrf-token header.
 */
export const getCsrfCookieOptions = () => ({
  httpOnly: false,
  secure: isProduction(),
  sameSite: "lax",
  path: "/",
  maxAge: CSRF_TOKEN_MAX_AGE_MS
});

/**
 * Standard cookie options for password reset authorization cookie (pronutrition.reset_auth)
 */
export const getResetCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: RESET_TOKEN_MAX_AGE_MS
});

/**
 * Standard cookie options for clearing cookies on logout or session revocation
 */
export const getClearCookieOptions = (path = "/", httpOnly = true) => ({
  httpOnly,
  secure: isProduction(),
  sameSite: "lax",
  path
});

/**
 * Helper to clear all authentication credentials from client cookies
 */
export const clearAuthCookies = (res) => {
  res.clearCookie(ACCESS_COOKIE_NAME, getClearCookieOptions("/"));
  res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions("/api/v1/auth"));
  res.clearCookie(RESET_COOKIE_NAME, getClearCookieOptions("/api/v1/auth"));
};
