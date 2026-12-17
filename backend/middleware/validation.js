export const validateRegister = (req, res, next) => {
  const { name, email, password, mobile, address } = req.body || {};
  const errors = [];

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    errors.push("Name is required and must be a non-empty string");
  } else if (name.trim().length < 2 || name.trim().length > 60) {
    errors.push("Name must be between 2 and 60 characters");
  }

  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!email || typeof email !== "string" || !emailRegex.test(email.trim())) {
    errors.push("A valid email address is required");
  }

  if (!password || typeof password !== "string") {
    errors.push("Password is required and must be a string");
  } else if (password.length < 6) {
    errors.push("Password must be at least 6 characters long");
  } else if (password.length > 128) {
    errors.push("Password must not exceed 128 characters");
  }

  if (mobile !== undefined && mobile !== null && mobile !== "") {
    if (typeof mobile !== "string") {
      errors.push("Mobile number must be a string");
    } else if (!/^[0-9+ -]{7,15}$/.test(mobile.trim())) {
      errors.push("Mobile number format is invalid");
    }
  }

  if (address !== undefined && address !== null) {
    if (typeof address !== "object" || Array.isArray(address)) {
      errors.push("Address must be an object with street, city, state, and pincode");
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
  }

  req.body.name = name.trim();
  req.body.email = email.toLowerCase().trim();

  next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};
  const errors = [];

  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!email || typeof email !== "string" || !emailRegex.test(email.trim())) {
    errors.push("A valid email address is required");
  }

  if (!password || typeof password !== "string" || password.trim().length === 0) {
    errors.push("Password is required");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
  }

  req.body.email = email.toLowerCase().trim();

  next();
};

export const validateForgotPassword = (req, res, next) => {
  const { email } = req.body || {};
  const emailRegex = /^\S+@\S+\.\S+$/;

  if (!email || typeof email !== "string" || !emailRegex.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: "A valid email address is required"
    });
  }

  req.body.email = email.toLowerCase().trim();
  next();
};

export const validateVerifyOtp = (req, res, next) => {
  const { email, otp } = req.body || {};
  const errors = [];

  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!email || typeof email !== "string" || !emailRegex.test(email.trim())) {
    errors.push("A valid email address is required");
  }

  if (!otp || typeof otp !== "string" || !/^\d{6}$/.test(otp.trim())) {
    errors.push("OTP must be a valid 6-digit numeric string");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
  }

  req.body.email = email.toLowerCase().trim();
  req.body.otp = otp.trim();
  next();
};

export const validateResetPassword = (req, res, next) => {
  const { email, newPassword } = req.body || {};
  const errors = [];

  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!email || typeof email !== "string" || !emailRegex.test(email.trim())) {
    errors.push("A valid email address is required");
  }

  if (!newPassword || typeof newPassword !== "string") {
    errors.push("New password is required and must be a string");
  } else if (newPassword.length < 6) {
    errors.push("New password must be at least 6 characters long");
  } else if (newPassword.length > 128) {
    errors.push("New password must not exceed 128 characters");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
  }

  req.body.email = email.toLowerCase().trim();
  next();
};
