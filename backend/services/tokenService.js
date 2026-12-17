import * as jose from "jose";
import crypto from "crypto";
import RevokedToken from "../models/RevokedToken.js";
import {
  JWT_ACCESS_SECRET,
  JWT_RESET_SECRET
} from "../config/jwtConfig.js";

const accessKey = new TextEncoder().encode(JWT_ACCESS_SECRET);
const resetKey = new TextEncoder().encode(JWT_RESET_SECRET);

/**
 * Generate a signed JWT access token for an authenticated user.
 * 
 * Target specification:
 * - 15-minute lifetime
 * - Alg: HS256
 * - Claims: sub (userId), role, tv (tokenVersion)
 * - Standard claims: iss, aud, iat, exp, jti
 * - Zero sensitive profile data (no email, mobile, password, or address)
 * 
 * @param {Object} user
 * @returns {Promise<string>} Signed JWT string
 */
export async function generateAccessToken(user) {
  const userId = user._id ? user._id.toString() : String(user.id);
  const tokenVersion = typeof user.tokenVersion === "number" ? user.tokenVersion : 0;
  const role = user.role || "customer";

  const token = await new jose.SignJWT({
    sub: userId,
    role,
    tv: tokenVersion
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setIssuer("pronutrition-api")
    .setAudience("pronutrition-client")
    .setExpirationTime("15m")
    .setJti(crypto.randomUUID())
    .sign(accessKey);

  return token;
}

/**
 * Verify a signed JWT access token.
 * Validates cryptographic signature, issuer, audience, and expiration.
 * 
 * @param {string} token
 * @returns {Promise<{ valid: boolean, payload?: Object, error?: string, expired?: boolean }>}
 */
export async function verifyAccessToken(token) {
  try {
    const { payload, protectedHeader } = await jose.jwtVerify(token, accessKey, {
      issuer: "pronutrition-api",
      audience: "pronutrition-client"
    });
    return { valid: true, payload, protectedHeader };
  } catch (err) {
    const isExpired = err.code === "ERR_JWT_EXPIRED" || err.message?.includes("exp claim");
    return {
      valid: false,
      error: err.code || err.message,
      expired: Boolean(isExpired)
    };
  }
}

/**
 * Revoke a single access token by its JTI (used during single-device logout)
 * Persists to MongoDB with a TTL index matching token expiration.
 * 
 * @param {string} jti
 * @param {number} expSeconds
 * @param {string} reason
 */
export async function revokeAccessTokenJti(jti, expSeconds, reason = "logout") {
  if (!jti) return;
  const expiresAt = expSeconds ? new Date(expSeconds * 1000) : new Date(Date.now() + 15 * 60 * 1000);
  try {
    await RevokedToken.create({
      jti,
      expiresAt,
      reason
    });
  } catch (err) {
    if (err.code !== 11000) {
      console.error("Failed to persist revoked token JTI:", err.message);
    }
  }
}

/**
 * Check if an access token JTI has been explicitly revoked
 * @param {string} jti
 * @returns {Promise<boolean>}
 */
export async function isAccessTokenRevoked(jti) {
  if (!jti) return false;
  try {
    const exists = await RevokedToken.exists({ jti });
    return Boolean(exists);
  } catch {
    return false;
  }
}

/**
 * Generate a cryptographically secure random opaque refresh token (40 bytes hex = 80 chars).
 * @returns {string}
 */
export function generateRefreshToken() {
  return crypto.randomBytes(40).toString("hex");
}

/**
 * Compute SHA-256 hash of a raw token for secure database storage and lookup.
 * @param {string} token
 * @returns {string} 64-character lowercase hex digest
 */
export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Generate a signed short-lived JWT token for password reset authorization (15m lifetime).
 * @param {Object} user
 * @returns {Promise<string>}
 */
export async function generateResetToken(user) {
  const userId = user._id ? user._id.toString() : String(user.id);
  return await new jose.SignJWT({
    sub: userId,
    email: user.email,
    purpose: "password_reset"
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setIssuer("pronutrition-api")
    .setAudience("pronutrition-client")
    .setExpirationTime("15m")
    .setJti(crypto.randomUUID())
    .sign(resetKey);
}

/**
 * Verify a password reset authorization token.
 * @param {string} token
 * @returns {Promise<{ valid: boolean, payload?: Object, error?: string, expired?: boolean }>}
 */
export async function verifyResetToken(token) {
  try {
    const { payload } = await jose.jwtVerify(token, resetKey, {
      issuer: "pronutrition-api",
      audience: "pronutrition-client"
    });

    if (payload.purpose !== "password_reset") {
      return { valid: false, error: "Invalid token purpose", expired: false };
    }

    return { valid: true, payload };
  } catch (err) {
    const isExpired = err.code === "ERR_JWT_EXPIRED" || err.message?.includes("exp claim");
    return {
      valid: false,
      error: err.code || err.message,
      expired: Boolean(isExpired)
    };
  }
}
