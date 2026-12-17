import crypto from "crypto";
import argon2 from "argon2";
import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";
import PasswordResetOtp from "../models/PasswordResetOtp.js";
import { generateCsrfToken } from "../middleware/csrf.js";
import { sendPasswordResetOtpEmail } from "../services/emailService.js";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  RESET_COOKIE_NAME,
  REFRESH_TOKEN_MAX_AGE_MS,
  getAccessCookieOptions,
  getRefreshCookieOptions,
  getCsrfCookieOptions,
  getResetCookieOptions,
  clearAuthCookies
} from "../config/jwtConfig.js";
import {
  generateAccessToken,
  verifyAccessToken,
  revokeAccessTokenJti,
  generateRefreshToken,
  hashToken,
  generateResetToken,
  verifyResetToken
} from "../services/tokenService.js";

// GET /api/v1/auth/csrf-token
export const getCsrfToken = (req, res) => {
  let token = req.csrfToken || req.cookies?.[CSRF_COOKIE_NAME];
  if (!token) {
    token = generateCsrfToken("guest");
    res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  }

  return res.status(200).json({
    success: true,
    csrfToken: token
  });
};

// POST /api/v1/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, mobile, address } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists"
      });
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id
    });

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      mobile: mobile || "",
      address: address || {},
      tokenVersion: 0
    });

    // Generate JWT access token & cryptographically random refresh token
    const accessToken = await generateAccessToken(user);
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);
    const tokenFamily = crypto.randomUUID();

    // Persist hashed refresh token with family identifier
    await RefreshToken.create({
      user: user._id,
      tokenHash,
      tokenFamily,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_MS),
      ipAddress: req.ip || "",
      userAgent: req.headers["user-agent"] || ""
    });

    // Set HttpOnly authentication cookies
    res.cookie(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
    res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());

    // Generate account-bound CSRF token
    const csrfToken = generateCsrfToken(`u_${user._id.toString()}`);
    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: user.toSafeObject(),
      csrfToken
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : "";

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isMatch = await argon2.verify(user.passwordHash, password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Generate fresh credentials
    const accessToken = await generateAccessToken(user);
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);
    const tokenFamily = crypto.randomUUID();

    await RefreshToken.create({
      user: user._id,
      tokenHash,
      tokenFamily,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_MS),
      ipAddress: req.ip || "",
      userAgent: req.headers["user-agent"] || ""
    });

    res.cookie(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
    res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());

    // Generate account-bound CSRF token
    const csrfToken = generateCsrfToken(`u_${user._id.toString()}`);
    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: user.toSafeObject(),
      csrfToken
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/refresh
export const refreshToken = async (req, res, next) => {
  try {
    const rawToken =
      req.cookies?.[REFRESH_COOKIE_NAME] ||
      req.body?.refreshToken ||
      req.headers["x-refresh-token"];

    if (!rawToken || typeof rawToken !== "string") {
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        code: "REFRESH_TOKEN_REQUIRED",
        message: "Refresh token is missing. Please log in."
      });
    }

    const tokenHash = hashToken(rawToken.trim());
    const tokenDoc = await RefreshToken.findOne({ tokenHash });

    if (!tokenDoc) {
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        code: "INVALID_REFRESH_TOKEN",
        message: "Invalid refresh token. Please log in again."
      });
    }

    const clientIp = req.ip || "";
    const clientUserAgent = req.headers["user-agent"] || "";

    // Helper to execute full family revocation on token reuse detection
    const triggerFamilyRevocation = async (reason = "reuse_detected") => {
      console.warn(
        `[Security] Refresh token reuse detected for user ${tokenDoc.user}. Revoking family ${tokenDoc.tokenFamily}. Reason: ${reason}`
      );

      // Invalidate all tokens in family
      await RefreshToken.updateMany(
        { tokenFamily: tokenDoc.tokenFamily },
        {
          $set: {
            revoked: true,
            revokedAt: new Date(),
            revocationReason: "reuse_detected"
          }
        }
      );

      // Increment tokenVersion to immediately revoke active access tokens across all devices
      await User.findByIdAndUpdate(tokenDoc.user, { $inc: { tokenVersion: 1 } });

      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        code: "TOKEN_REUSE_DETECTED",
        message: "Security violation: Refresh token reuse detected. All sessions terminated."
      });
    };

    // Refresh Token Reuse Detection with Bound Grace Window
    if (tokenDoc.revoked) {
      const isRotated = tokenDoc.revocationReason === "rotated";
      const isWithinGraceWindow =
        tokenDoc.revokedAt && Date.now() - new Date(tokenDoc.revokedAt).getTime() < 15000;

      // Strict client binding: User-Agent and IP (if recorded) must match the bound client
      const isSameClient =
        (tokenDoc.userAgent ? clientUserAgent === tokenDoc.userAgent : !clientUserAgent) &&
        (tokenDoc.ipAddress ? clientIp === tokenDoc.ipAddress : true);

      if (isRotated && isWithinGraceWindow && isSameClient) {
        // Legitimate concurrent request from the same client within the 15-second grace window.
        // Conservative strategy: Securely reject requiring fresh login without returning replacement credentials.
        // Do NOT revoke the token family (preserving the replacement token issued to the winning concurrent request).
        clearAuthCookies(res);
        return res.status(401).json({
          success: false,
          code: "TOKEN_ALREADY_ROTATED",
          message: "Refresh token has already been rotated. Please log in again."
        });
      }

      // Replay by a second client (cross-client replay within grace window) OR replay after grace window:
      return await triggerFamilyRevocation(
        !isSameClient ? "cross_client_replay_in_grace_window" : "expired_grace_window_replay"
      );
    }

    // Expiration check
    if (new Date() > tokenDoc.expiresAt) {
      tokenDoc.revoked = true;
      tokenDoc.revokedAt = new Date();
      tokenDoc.revocationReason = "expired";
      await tokenDoc.save();

      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        code: "REFRESH_TOKEN_EXPIRED",
        message: "Refresh token has expired. Please log in again."
      });
    }

    // User check
    const user = await User.findById(tokenDoc.user).select("-passwordHash");
    if (!user) {
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        code: "USER_NOT_FOUND",
        message: "User account no longer exists."
      });
    }

    // Token Rotation: Generate new token in same family
    const newRawRefreshToken = generateRefreshToken();
    const newHash = hashToken(newRawRefreshToken);

    // Atomically claim the token: transition from revoked: false to revoked: true
    const claimedDoc = await RefreshToken.findOneAndUpdate(
      { _id: tokenDoc._id, revoked: false },
      {
        $set: {
          revoked: true,
          revokedAt: new Date(),
          revocationReason: "rotated",
          replacedByTokenHash: newHash
        }
      },
      { returnDocument: "after" }
    );

    if (!claimedDoc) {
      // Another concurrent request won the race and claimed this token at this exact moment!
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        code: "TOKEN_ALREADY_ROTATED",
        message: "Refresh token has already been rotated. Please log in again."
      });
    }

    // Persist new replacement refresh token (strictly hash only)
    await RefreshToken.create({
      user: user._id,
      tokenHash: newHash,
      tokenFamily: tokenDoc.tokenFamily,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_MS),
      ipAddress: clientIp,
      userAgent: clientUserAgent
    });

    const accessToken = await generateAccessToken(user);

    res.cookie(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
    res.cookie(REFRESH_COOKIE_NAME, newRawRefreshToken, getRefreshCookieOptions());

    const csrfToken = generateCsrfToken(`u_${user._id.toString()}`);
    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      user: user.toSafeObject(),
      csrfToken
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/auth/me
export const getMe = async (req, res, next) => {
  try {
    const authUserId = req.user?._id?.toString() || req.userId?.toString();
    let csrfToken = req.csrfToken || req.cookies?.[CSRF_COOKIE_NAME];
    if (!csrfToken) {
      csrfToken = generateCsrfToken(authUserId ? `u_${authUserId}` : "guest");
      res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
    }

    return res.status(200).json({
      success: true,
      user: req.user.toSafeObject ? req.user.toSafeObject() : req.user,
      csrfToken
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/auth/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { name, mobile, address } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    if (name && typeof name === "string" && name.trim()) {
      user.name = name.trim();
    }
    if (mobile !== undefined && typeof mobile === "string") {
      user.mobile = mobile.trim();
    }
    if (address && typeof address === "object" && !Array.isArray(address)) {
      user.address = {
        street: address.street !== undefined ? address.street : user.address?.street || "",
        city: address.city !== undefined ? address.city : user.address?.city || "",
        state: address.state !== undefined ? address.state : user.address?.state || "",
        pincode: address.pincode !== undefined ? address.pincode : user.address?.pincode || ""
      };
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: user.toSafeObject()
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/logout
export const logout = async (req, res, next) => {
  try {
    // 1. Immediate Access Token Invalidation: Revoke JTI in RevokedToken collection
    let rawAccessToken = req.cookies?.[ACCESS_COOKIE_NAME];
    if (!rawAccessToken && req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      rawAccessToken = req.headers.authorization.substring(7).trim();
    }

    if (rawAccessToken) {
      const verification = await verifyAccessToken(rawAccessToken);
      if (verification.valid && verification.payload.jti) {
        await revokeAccessTokenJti(
          verification.payload.jti,
          verification.payload.exp,
          "logout"
        );
      }
    }

    // 2. Revoke Refresh Token in MongoDB
    const rawRefreshToken =
      req.cookies?.[REFRESH_COOKIE_NAME] ||
      req.body?.refreshToken ||
      req.headers["x-refresh-token"];

    if (rawRefreshToken && typeof rawRefreshToken === "string") {
      const tokenHash = hashToken(rawRefreshToken.trim());
      await RefreshToken.updateOne(
        { tokenHash },
        {
          $set: {
            revoked: true,
            revokedAt: new Date(),
            revocationReason: "logout"
          }
        }
      );
    }

    clearAuthCookies(res);

    // Issue fresh guest CSRF token
    const guestCsrf = generateCsrfToken("guest");
    res.cookie(CSRF_COOKIE_NAME, guestCsrf, getCsrfCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Logout successful",
      csrfToken: guestCsrf
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/logout-all
export const logoutAll = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Revoke the calling access token's JTI
    let rawAccessToken = req.cookies?.[ACCESS_COOKIE_NAME];
    if (!rawAccessToken && req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      rawAccessToken = req.headers.authorization.substring(7).trim();
    }
    if (rawAccessToken) {
      const verification = await verifyAccessToken(rawAccessToken);
      if (verification.valid && verification.payload.jti) {
        await revokeAccessTokenJti(
          verification.payload.jti,
          verification.payload.exp,
          "logout_all"
        );
      }
    }

    // 2. Revoke all active refresh tokens in MongoDB
    await RefreshToken.updateMany(
      { user: userId, revoked: false },
      {
        $set: {
          revoked: true,
          revokedAt: new Date(),
          revocationReason: "logout_all"
        }
      }
    );

    // 3. Bump tokenVersion to immediately invalidate all outstanding JWT access tokens globally
    await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });

    clearAuthCookies(res);

    const guestCsrf = generateCsrfToken("guest");
    res.cookie(CSRF_COOKIE_NAME, guestCsrf, getCsrfCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Logged out from all devices successfully",
      csrfToken: guestCsrf
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/forgot-password
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const genericResponse = {
      success: true,
      message: "If an account with that email exists, a password reset code has been sent."
    };

    if (!email || typeof email !== "string") {
      return res.status(200).json(genericResponse);
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    // Cooldown check (60 seconds)
    const latestOtp = await PasswordResetOtp.findOne({ user: user._id }).sort({ createdAt: -1 });
    if (latestOtp && (Date.now() - new Date(latestOtp.createdAt).getTime()) < 60 * 1000) {
      return res.status(429).json({
        success: false,
        message: "Please wait at least 60 seconds before requesting another verification code."
      });
    }

    // Invalidate prior unused OTPs for this user
    await PasswordResetOtp.updateMany(
      { user: user._id, used: false },
      { used: true }
    );

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await argon2.hash(otp, { type: argon2.argon2id });

    await PasswordResetOtp.create({
      user: user._id,
      otpHash,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      attempts: 0,
      used: false
    });

    await sendPasswordResetOtpEmail({
      to: user.email,
      name: user.name,
      otp
    });

    return res.status(200).json(genericResponse);
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/verify-otp
export const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : "";

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification code or request."
      });
    }

    const otpRecord = await PasswordResetOtp.findOne({
      user: user._id,
      used: false
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "No active verification code found. Please request a new one."
      });
    }

    if (new Date() > otpRecord.expiresAt) {
      otpRecord.used = true;
      await otpRecord.save();
      return res.status(400).json({
        success: false,
        message: "Verification code has expired. Please request a new one."
      });
    }

    if (otpRecord.attempts >= 5) {
      otpRecord.used = true;
      await otpRecord.save();
      return res.status(400).json({
        success: false,
        message: "Maximum verification attempts exceeded. Please request a new code."
      });
    }

    const isMatch = await argon2.verify(otpRecord.otpHash, otp);
    if (!isMatch) {
      otpRecord.attempts += 1;
      if (otpRecord.attempts >= 5) {
        otpRecord.used = true;
      }
      await otpRecord.save();

      const remaining = Math.max(0, 5 - otpRecord.attempts);
      return res.status(400).json({
        success: false,
        message: remaining > 0
          ? `Invalid verification code. ${remaining} attempt(s) remaining.`
          : "Maximum verification attempts exceeded. Please request a new code."
      });
    }

    otpRecord.used = true;
    otpRecord.usedAt = new Date();
    await otpRecord.save();

    // Issue short-lived password reset authorization token
    const resetToken = await generateResetToken(user);
    res.cookie(RESET_COOKIE_NAME, resetToken, getResetCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Verification successful. You may now reset your password.",
      resetToken
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/reset-password
export const resetPassword = async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : "";

    const resetToken =
      req.cookies?.[RESET_COOKIE_NAME] ||
      req.body?.resetToken ||
      req.headers["x-reset-token"];

    if (!resetToken) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You must verify your OTP before resetting password."
      });
    }

    const verification = await verifyResetToken(resetToken);
    if (!verification.valid) {
      res.clearCookie(RESET_COOKIE_NAME, { path: "/api/v1/auth" });
      return res.status(403).json({
        success: false,
        message: verification.expired
          ? "Password reset authorization has expired. Please verify a new OTP."
          : "Invalid password reset authorization. Please verify a new OTP."
      });
    }

    if (verification.payload.email !== normalizedEmail) {
      return res.status(403).json({
        success: false,
        message: "Password reset identity mismatch."
      });
    }

    const user = await User.findById(verification.payload.sub);
    if (!user) {
      res.clearCookie(RESET_COOKIE_NAME, { path: "/api/v1/auth" });
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id
    });

    user.passwordHash = passwordHash;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await RefreshToken.updateMany(
      { user: user._id, revoked: false },
      {
        $set: {
          revoked: true,
          revokedAt: new Date(),
          revocationReason: "password_reset"
        }
      }
    );

    clearAuthCookies(res);

    const guestCsrf = generateCsrfToken("guest");
    res.cookie(CSRF_COOKIE_NAME, guestCsrf, getCsrfCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please log in with your new password.",
      csrfToken: guestCsrf
    });
  } catch (error) {
    next(error);
  }
};
