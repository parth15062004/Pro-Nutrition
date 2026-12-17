import express from "express";
import {
  register,
  login,
  getMe,
  logout,
  logoutAll,
  refreshToken,
  getCsrfToken,
  updateProfile,
  forgotPassword,
  verifyOtp,
  resetPassword
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateVerifyOtp,
  validateResetPassword
} from "../middleware/validation.js";
import {
  authLimiter,
  forgotPasswordLimiter,
  verifyOtpLimiter
} from "../middleware/rateLimiter.js";
import { verifyCsrf } from "../middleware/csrf.js";

const router = express.Router();

// Public CSRF retrieval
router.get("/csrf-token", getCsrfToken);

// Public authentication endpoints
router.post("/register", authLimiter, validateRegister, register);
router.post("/login", authLimiter, validateLogin, login);

// Token refresh endpoint (POST /api/v1/auth/refresh requires CSRF)
router.post("/refresh", authLimiter, verifyCsrf, refreshToken);

// Password recovery endpoints
router.post("/forgot-password", forgotPasswordLimiter, validateForgotPassword, forgotPassword);
router.post("/verify-otp", verifyOtpLimiter, validateVerifyOtp, verifyCsrf, verifyOtp);
router.post("/reset-password", authLimiter, validateResetPassword, verifyCsrf, resetPassword);

// Protected read-only profile (safe GET method)
router.get("/me", requireAuth, getMe);

// Protected state-changing profile update (requires auth + CSRF token)
router.patch("/profile", requireAuth, verifyCsrf, updateProfile);

// State-changing logout (clears tokens and revokes refresh token; requires CSRF)
router.post("/logout", verifyCsrf, logout);

// Protected logout from all devices (revokes all refresh tokens and bumps tokenVersion)
router.post("/logout-all", requireAuth, verifyCsrf, logoutAll);

export default router;
