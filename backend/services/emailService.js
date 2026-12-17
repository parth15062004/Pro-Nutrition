import nodemailer from "nodemailer";

// In-memory reference for automated test verification without leaking to logs
let _lastDispatchedEmail = null;

export const getLastDispatchedEmail = () => _lastDispatchedEmail;

const createTransporter = () => {
  if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  });
};

/**
 * Dispatches password reset OTP email
 * @param {Object} options - { to, name, otp }
 */
export const sendPasswordResetOtpEmail = async ({ to, name, otp }) => {
  // Capture for automated backend verification tests
  _lastDispatchedEmail = {
    to,
    name,
    otp,
    dispatchedAt: new Date()
  };

  const transporter = createTransporter();
  const recipientName = name || "Athlete";
  const fromAddress = process.env.EMAIL_FROM || '"ProNutrition Support" <no-reply@pronutrition.com>';

  const mailOptions = {
    from: fromAddress,
    to,
    subject: "ProNutrition - Password Reset Verification Code",
    text: `Hello ${recipientName},\n\nYou requested a password reset for your ProNutrition account.\n\nYour 6-digit verification code is: ${otp}\n\nThis code is valid for 10 minutes. If you did not request this, please ignore this email.\n\n- The ProNutrition Team`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #111;">
        <h2 style="color: #1F5A46; margin-bottom: 16px;">ProNutrition Password Reset</h2>
        <p>Hello <strong>${recipientName}</strong>,</p>
        <p>We received a request to reset your ProNutrition account password. Use the verification code below to proceed:</p>
        <div style="background: #f4f6f5; padding: 18px; border-radius: 8px; text-align: center; margin: 24px 0; letter-spacing: 6px; font-size: 28px; font-weight: bold; color: #1F5A46;">
          ${otp}
        </div>
        <p style="font-size: 14px; color: #666;">This code is valid for <strong>10 minutes</strong> and can only be used once. Maximum 5 verification attempts are allowed.</p>
        <p style="font-size: 14px; color: #666;">If you did not request this reset, you can safely ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="font-size: 12px; color: #999;">Pro Nutrition — Fuel Your Potential</p>
      </div>
    `
  };

  if (!transporter) {
    // Development fallback when SMTP credentials are not configured in local environment
    console.log(`[EmailService] SMTP not configured. Simulated password reset email sent to: ${to}`);
    return { success: true, simulated: true };
  }

  const info = await transporter.sendMail(mailOptions);
  return { success: true, messageId: info.messageId, simulated: false };
};
