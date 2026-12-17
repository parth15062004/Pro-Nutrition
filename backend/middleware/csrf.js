import crypto from "crypto";
import {
  CSRF_COOKIE_NAME,
  CSRF_SECRET,
  ACCESS_COOKIE_NAME,
  getCsrfCookieOptions
} from "../config/jwtConfig.js";
import { verifyAccessToken } from "../services/tokenService.js";

/**
 * Generate a cryptographically signed CSRF token bound to an account or guest session:
 * rawToken.binding.timestamp.signature
 * 
 * @param {string} [binding="guest"] - User ID or "guest"
 * @returns {string}
 */
export const generateCsrfToken = (binding = "guest") => {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const cleanBinding = String(binding).trim() || "guest";
  const timestamp = Date.now().toString();
  const payload = `${rawToken}.${cleanBinding}.${timestamp}`;

  const signature = crypto
    .createHmac("sha256", CSRF_SECRET)
    .update(payload)
    .digest("hex");

  return `${payload}.${signature}`;
};

/**
 * Verify HMAC signature and structure of a signed CSRF token.
 * Supports both modern bound tokens (raw.binding.timestamp.sig) and legacy (raw.sig).
 * 
 * @param {string} tokenString
 * @returns {{ valid: boolean, raw?: string, binding?: string, timestamp?: number }}
 */
export const verifyCsrfSignature = (tokenString) => {
  if (!tokenString || typeof tokenString !== "string") {
    return { valid: false };
  }

  const parts = tokenString.split(".");

  // 1. Bound format: raw.binding.timestamp.signature
  if (parts.length === 4) {
    const [raw, binding, timestampStr, signature] = parts;
    if (!raw || !binding || !timestampStr || !signature || signature.length !== 64) {
      return { valid: false };
    }

    const payload = `${raw}.${binding}.${timestampStr}`;
    const expectedSignature = crypto
      .createHmac("sha256", CSRF_SECRET)
      .update(payload)
      .digest("hex");

    try {
      const match = crypto.timingSafeEqual(
        Buffer.from(signature, "hex"),
        Buffer.from(expectedSignature, "hex")
      );
      if (!match) return { valid: false };

      // Validate token age (must be within 7 days)
      const timestamp = parseInt(timestampStr, 10);
      const maxAgeMs = 7 * 24 * 60 * 60 * 1000;
      if (isNaN(timestamp) || Date.now() - timestamp > maxAgeMs) {
        return { valid: false };
      }

      return { valid: true, raw, binding, timestamp };
    } catch {
      return { valid: false };
    }
  }

  // 2. Legacy format: raw.signature
  if (parts.length === 2) {
    const [raw, signature] = parts;
    if (!raw || !signature || signature.length !== 64) {
      return { valid: false };
    }

    const expectedSignature = crypto
      .createHmac("sha256", CSRF_SECRET)
      .update(raw)
      .digest("hex");

    try {
      const match = crypto.timingSafeEqual(
        Buffer.from(signature, "hex"),
        Buffer.from(expectedSignature, "hex")
      );
      return { valid: match, raw, binding: "guest" };
    } catch {
      return { valid: false };
    }
  }

  return { valid: false };
};

/**
 * Helper to identify authenticated user ID from request context or access token
 */
const getRequestUserId = async (req) => {
  if (req.user?._id) {
    return req.user._id.toString();
  }
  if (req.userId) {
    return req.userId.toString();
  }

  const token = req.cookies?.[ACCESS_COOKIE_NAME];
  if (token) {
    const verification = await verifyAccessToken(token);
    if (verification.valid && verification.payload?.sub) {
      return verification.payload.sub;
    }
  }

  return null;
};

/**
 * Middleware to ensure request has a valid CSRF token and synchronize the readable XSRF-TOKEN cookie.
 * Ensures authenticated requests receive a user-bound CSRF token.
 */
export const initCsrf = async (req, res, next) => {
  try {
    const existingCookie = req.cookies?.[CSRF_COOKIE_NAME];

    if (existingCookie) {
      const parsed = verifyCsrfSignature(existingCookie);
      if (parsed.valid) {
        req.csrfToken = existingCookie;
        return next();
      }
    }

    // Only automatically initialize CSRF cookie on safe read operations (GET, HEAD, OPTIONS)
    // Mutation endpoints (register, login, refresh, logout) manage their own synchronized token issuance
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const authUserId = await getRequestUserId(req);
      const expectedBinding = authUserId ? `u_${authUserId}` : "guest";
      const freshToken = generateCsrfToken(expectedBinding);
      res.cookie(CSRF_COOKIE_NAME, freshToken, getCsrfCookieOptions());
      req.csrfToken = freshToken;
    }

    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Middleware to verify CSRF token on state-changing operations.
 * Enforces Origin validation, signed double-submit comparison, and session/account binding.
 */
export const verifyCsrf = async (req, res, next) => {
  // Safe HTTP methods do not modify server state
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  // 1. Defense-in-depth: Origin verification when header is present
  const origin = req.headers["origin"];
  if (origin) {
    const allowedOrigins = [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5000",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:5174",
      "http://127.0.0.1:5000"
    ];

    try {
      const parsedOrigin = new URL(origin).origin;
      const isAllowed =
        allowedOrigins.includes(parsedOrigin) ||
        (process.env.ALLOWED_ORIGINS &&
          process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).includes(parsedOrigin));

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          code: "CSRF_ORIGIN_UNAUTHORIZED",
          message: "CSRF verification failed: Origin not authorized."
        });
      }
    } catch {
      return res.status(403).json({
        success: false,
        code: "CSRF_ORIGIN_MALFORMED",
        message: "CSRF verification failed: Malformed Origin header."
      });
    }
  }

  // 2. Token Extraction
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const clientToken =
    req.headers["x-csrf-token"] ||
    req.headers["x-xsrf-token"] ||
    req.headers["csrf-token"] ||
    req.body?._csrf;

  if (!cookieToken || !clientToken) {
    return res.status(403).json({
      success: false,
      code: "CSRF_TOKEN_MISSING",
      message: "CSRF token missing. State-changing requests require a valid CSRF token."
    });
  }

  // 3. Cryptographic Signature Validation
  const clientParsed = verifyCsrfSignature(clientToken);
  const cookieParsed = verifyCsrfSignature(cookieToken);

  if (!clientParsed.valid || !cookieParsed.valid) {
    return res.status(403).json({
      success: false,
      code: "CSRF_SIGNATURE_INVALID",
      message: "Invalid CSRF token signature. Request rejected."
    });
  }

  // 4. Constant-Time Double-Submit Comparison
  const isMatch =
    typeof clientToken === "string" &&
    cookieToken.length === clientToken.length &&
    crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(clientToken));

  if (!isMatch) {
    return res.status(403).json({
      success: false,
      code: "CSRF_TOKEN_MISMATCH",
      message: "Invalid CSRF token. Request rejected."
    });
  }

  // 5. Account/Session Binding Validation
  // Ensures a CSRF token issued to Account A cannot be reused against Account B's session
  const authUserId = await getRequestUserId(req);
  if (authUserId) {
    const expectedBinding = `u_${authUserId}`;
    // If the token is explicitly bound to a different user, reject cross-account replay!
    if (clientParsed.binding && clientParsed.binding !== "guest" && clientParsed.binding !== expectedBinding) {
      return res.status(403).json({
        success: false,
        code: "CSRF_ACCOUNT_MISMATCH",
        message: "CSRF verification failed: Token is bound to a different user account."
      });
    }
  }

  next();
};
