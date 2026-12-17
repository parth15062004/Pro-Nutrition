import rateLimit from "express-rate-limit";

// Rate limiter for general sensitive authentication operations (register, login)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "test" ? 1000 : (process.env.NODE_ENV === "production" ? 20 : 100), // Strict 20 in production, 100 in dev, isolated 1000 in automated test suites
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts from this IP address. Please try again after 15 minutes."
  }
});

// Stricter rate limiter for forgot-password requests (mitigate email flooding)
export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "test" ? 1000 : (process.env.NODE_ENV === "production" ? 3 : 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password reset requests from this IP. Please wait 15 minutes before trying again."
  }
});

// Stricter rate limiter for OTP verification (mitigate brute force attacks)
export const verifyOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "test" ? 1000 : (process.env.NODE_ENV === "production" ? 5 : 30),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many OTP verification attempts. Please wait 15 minutes before trying again."
  }
});


