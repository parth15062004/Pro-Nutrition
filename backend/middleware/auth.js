import User from "../models/User.js";
import { verifyAccessToken, isAccessTokenRevoked } from "../services/tokenService.js";
import { ACCESS_COOKIE_NAME } from "../config/jwtConfig.js";

/**
 * Enforce authentication via signed JWT access token.
 * Reads token from HttpOnly cookie `pronutrition.access` (with Bearer header fallback).
 * Validates expiration, cryptographic signature, JTI revocation, user existence, and tokenVersion.
 */
export const requireAuth = async (req, res, next) => {
  try {
    let token = req.cookies?.[ACCESS_COOKIE_NAME];

    // Fallback: Support Bearer token in Authorization header for API testing/tools
    if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.substring(7).trim();
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        code: "AUTHENTICATION_REQUIRED",
        message: "Authentication required. Please log in."
      });
    }

    const verification = await verifyAccessToken(token);
    if (!verification.valid) {
      return res.status(401).json({
        success: false,
        code: verification.expired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
        message: verification.expired
          ? "Access token has expired. Please refresh your session."
          : "Invalid authentication token. Please log in again."
      });
    }

    const { payload } = verification;

    // Check if the specific token JTI was revoked (e.g. during single-device logout)
    if (payload.jti && (await isAccessTokenRevoked(payload.jti))) {
      return res.status(401).json({
        success: false,
        code: "TOKEN_REVOKED",
        message: "Session has been invalidated. Please log in again."
      });
    }

    const user = await User.findById(payload.sub).select("-passwordHash");
    if (!user) {
      return res.status(401).json({
        success: false,
        code: "USER_NOT_FOUND",
        message: "User account no longer exists. Please log in again."
      });
    }

    // Enforce immediate token revocation if tokenVersion was bumped
    if (typeof payload.tv === "number" && user.tokenVersion !== payload.tv) {
      return res.status(401).json({
        success: false,
        code: "TOKEN_REVOKED",
        message: "Session has been invalidated. Please log in again."
      });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional authentication middleware for public endpoints that may benefit from user context.
 */
export const optionalAuth = async (req, res, next) => {
  try {
    let token = req.cookies?.[ACCESS_COOKIE_NAME];

    if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.substring(7).trim();
    }

    if (token) {
      const verification = await verifyAccessToken(token);
      if (verification.valid) {
        const { payload } = verification;
        if (payload.jti && (await isAccessTokenRevoked(payload.jti))) {
          return next();
        }
        const user = await User.findById(payload.sub).select("-passwordHash");
        if (user && (typeof payload.tv !== "number" || user.tokenVersion === payload.tv)) {
          req.user = user;
          req.userId = user._id;
        }
      }
    }

    next();
  } catch {
    next();
  }
};
