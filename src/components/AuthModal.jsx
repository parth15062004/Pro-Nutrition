import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ onShowToast }) {
  const {
    user,
    isAuthenticated,
    isAuthModalOpen,
    authModalView,
    authModalEmail,
    setAuthModalView,
    setAuthModalEmail,
    closeAuthModal,
    login,
    register,
    logout,
    forgotPassword,
    verifyOtp,
    resetPassword
  } = useAuth();

  // Form states
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    password: '',
    mobile: '',
    street: '',
    city: '',
    state: '',
    pincode: ''
  });
  const [showAddressFields, setShowAddressFields] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Status & error states
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Synchronize modal email state
  useEffect(() => {
    if (authModalEmail) {
      setForgotEmail(authModalEmail);
    }
  }, [authModalEmail]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Handle Escape key and body scroll locking
  useEffect(() => {
    if (!isAuthModalOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('modal-open');

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [isAuthModalOpen, closeAuthModal]);

  // Reset form errors when switching views
  const switchView = (view) => {
    setErrorMessage('');
    setSuccessMessage('');
    setAuthModalView(view);
  };

  if (!isAuthModalOpen) return null;

  // --- 1. Login Handler ---
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    
    if (!loginForm.email || !/^\S+@\S+\.\S+$/.test(loginForm.email.trim())) {
      setErrorMessage('Please provide a valid email address.');
      return;
    }
    if (!loginForm.password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login({
        email: loginForm.email.trim().toLowerCase(),
        password: loginForm.password
      });
      if (onShowToast) onShowToast(`Welcome back, ${res.user.name}!`, 'success');
      closeAuthModal();
      setLoginForm({ email: '', password: '' });
    } catch (err) {
      setErrorMessage(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  // --- 2. Register Handler ---
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!registerForm.name.trim() || registerForm.name.trim().length < 2) {
      setErrorMessage('Full name must be at least 2 characters long.');
      return;
    }
    if (!registerForm.email || !/^\S+@\S+\.\S+$/.test(registerForm.email.trim())) {
      setErrorMessage('A valid email address is required.');
      return;
    }
    if (!registerForm.password || registerForm.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (registerForm.mobile.trim() && !/^[0-9+ -]{7,15}$/.test(registerForm.mobile.trim())) {
      setErrorMessage('Please enter a valid mobile number (7-15 digits).');
      return;
    }

    const payload = {
      name: registerForm.name.trim(),
      email: registerForm.email.trim().toLowerCase(),
      password: registerForm.password,
      mobile: registerForm.mobile.trim()
    };

    if (showAddressFields && (registerForm.street || registerForm.city || registerForm.state || registerForm.pincode)) {
      payload.address = {
        street: registerForm.street.trim(),
        city: registerForm.city.trim(),
        state: registerForm.state.trim(),
        pincode: registerForm.pincode.trim()
      };
    }

    setLoading(true);
    try {
      const res = await register(payload);
      if (onShowToast) onShowToast(`Account created! Welcome, ${res.user.name}.`, 'success');
      closeAuthModal();
      setRegisterForm({
        name: '',
        email: '',
        password: '',
        mobile: '',
        street: '',
        city: '',
        state: '',
        pincode: ''
      });
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed. Please check inputs.');
    } finally {
      setLoading(false);
    }
  };

  // --- 3. Forgot Password Handler ---
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const email = forgotEmail.trim().toLowerCase();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword(email);
      setAuthModalEmail(email);
      setSuccessMessage(res.message);
      setResendCooldown(60);
      setTimeout(() => {
        switchView('verify-otp');
      }, 1400);
    } catch (err) {
      setErrorMessage(err.message || 'Unable to request verification code.');
    } finally {
      setLoading(false);
    }
  };

  // --- 4. Verify OTP Handler ---
  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!otpCode || !/^\d{6}$/.test(otpCode.trim())) {
      setErrorMessage('Please enter the 6-digit numeric verification code.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtp(forgotEmail, otpCode.trim());
      setSuccessMessage(res.message || 'Code verified successfully.');
      setTimeout(() => {
        switchView('reset-password');
      }, 800);
    } catch (err) {
      setErrorMessage(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setErrorMessage('');
    setLoading(true);
    try {
      const res = await forgotPassword(forgotEmail);
      setSuccessMessage(res.message);
      setResendCooldown(60);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  // --- 5. Reset Password Handler ---
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!newPassword || newPassword.length < 6) {
      setErrorMessage('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword(forgotEmail, newPassword);
      setSuccessMessage(res.message || 'Password successfully updated.');
      if (onShowToast) onShowToast('Password updated! Please log in.', 'success');
      setTimeout(() => {
        setLoginForm((prev) => ({ ...prev, email: forgotEmail, password: '' }));
        setOtpCode('');
        setNewPassword('');
        setConfirmPassword('');
        switchView('login');
      }, 1500);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  // --- 6. Logout Handler ---
  const handleLogoutClick = async () => {
    setLoading(true);
    try {
      await logout();
      if (onShowToast) onShowToast('Logged out successfully.', 'info');
      closeAuthModal();
    } catch (err) {
      setErrorMessage(err.message || 'Logout failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={closeAuthModal} role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="modal-dialog auth-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button
          type="button"
          className="modal-close-btn"
          onClick={closeAuthModal}
          aria-label="Close authentication window"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Modal Header */}
        <div className="auth-modal-header">
          <span className="auth-kicker">PRO NUTRITION • ATHLETE ACCESS</span>
          <h2 id="auth-modal-title" className="auth-modal-title">
            {authModalView === 'login' && 'ATHLETE SIGN IN'}
            {authModalView === 'register' && 'CREATE YOUR ACCOUNT'}
            {authModalView === 'forgot' && 'RESET PASSWORD'}
            {authModalView === 'verify-otp' && 'ENTER VERIFICATION CODE'}
            {authModalView === 'reset-password' && 'SET NEW PASSWORD'}
            {authModalView === 'profile' && 'MY ACCOUNT'}
          </h2>
          <p className="auth-modal-sub">
            {authModalView === 'login' && 'Access tailored formulations, saved orders, and training stacks.'}
            {authModalView === 'register' && 'Create your account to save orders and manage training nutrition.'}
            {authModalView === 'forgot' && 'Enter your email to request a 6-digit recovery code.'}
            {authModalView === 'verify-otp' && `Enter the 6-digit verification code for ${forgotEmail}. (Note: Live email delivery requires configured SMTP server.)`}
            {authModalView === 'reset-password' && 'Enter your new password below.'}
            {authModalView === 'profile' && 'Manage your credentials and delivery preferences.'}
          </p>
        </div>

        {/* Top View Selector Tabs (Only on Login or Register) */}
        {(authModalView === 'login' || authModalView === 'register') && !isAuthenticated && (
          <div className="auth-tab-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={authModalView === 'login'}
              className={`auth-tab-btn ${authModalView === 'login' ? 'is-active' : ''}`}
              onClick={() => switchView('login')}
            >
              SIGN IN
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authModalView === 'register'}
              className={`auth-tab-btn ${authModalView === 'register' ? 'is-active' : ''}`}
              onClick={() => switchView('register')}
            >
              REGISTER
            </button>
          </div>
        )}

        {/* Status Alerts */}
        {errorMessage && (
          <div className="auth-alert auth-alert-error" role="alert">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="alert-icon">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="auth-alert auth-alert-success" role="status">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="alert-icon">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span>{successMessage}</span>
          </div>
        )}

        {/* VIEW 1: LOGIN */}
        {authModalView === 'login' && !isAuthenticated && (
          <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
            <div className="auth-field-group">
              <label htmlFor="login-email" className="auth-label">
                EMAIL ADDRESS <span className="req-star">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="athlete@pronutrition.com"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                className="auth-input"
              />
            </div>

            <div className="auth-field-group">
              <div className="auth-label-row">
                <label htmlFor="login-password" className="auth-label">
                  PASSWORD <span className="req-star">*</span>
                </label>
                <button
                  type="button"
                  className="auth-text-link"
                  onClick={() => {
                    setForgotEmail(loginForm.email);
                    switchView('forgot');
                  }}
                >
                  Forgot password?
                </button>
              </div>
              <div className="auth-password-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="auth-input auth-password-input"
                />
                <button
                  type="button"
                  className="auth-pwd-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary auth-submit-btn">
              {loading ? 'SIGNING IN...' : 'SIGN IN'}
            </button>

            <div className="auth-switch-footer">
              <span>New to ProNutrition?</span>{' '}
              <button type="button" className="auth-text-link bold" onClick={() => switchView('register')}>
                Create an account
              </button>
            </div>
          </form>
        )}

        {/* VIEW 2: REGISTER */}
        {authModalView === 'register' && !isAuthenticated && (
          <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
            <div className="auth-field-group">
              <label htmlFor="reg-name" className="auth-label">
                FULL NAME <span className="req-star">*</span>
              </label>
              <input
                id="reg-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Marcus Vance"
                value={registerForm.name}
                onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                className="auth-input"
              />
            </div>

            <div className="auth-field-group">
              <label htmlFor="reg-email" className="auth-label">
                EMAIL ADDRESS <span className="req-star">*</span>
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                placeholder="marcus@example.com"
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                className="auth-input"
              />
            </div>

            <div className="auth-field-group">
              <label htmlFor="reg-password" className="auth-label">
                PASSWORD (MIN 6 CHARACTERS) <span className="req-star">*</span>
              </label>
              <div className="auth-password-wrapper">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                  className="auth-input auth-password-input"
                />
                <button
                  type="button"
                  className="auth-pwd-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="auth-field-group">
              <label htmlFor="reg-mobile" className="auth-label">
                MOBILE NUMBER <span className="optional-tag">(Optional)</span>
              </label>
              <input
                id="reg-mobile"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                value={registerForm.mobile}
                onChange={(e) => setRegisterForm({ ...registerForm, mobile: e.target.value })}
                className="auth-input"
              />
            </div>

            {/* Optional Address Accordion */}
            <div className="auth-accordion-section">
              <button
                type="button"
                className="auth-accordion-trigger"
                onClick={() => setShowAddressFields(!showAddressFields)}
                aria-expanded={showAddressFields}
              >
                <span>{showAddressFields ? '− Remove delivery address' : '+ Add delivery address (Optional)'}</span>
              </button>

              {showAddressFields && (
                <div className="auth-address-grid">
                  <div className="auth-field-group">
                    <label htmlFor="reg-street" className="auth-label">STREET ADDRESS</label>
                    <input
                      id="reg-street"
                      type="text"
                      placeholder="124 Athlete Way"
                      value={registerForm.street}
                      onChange={(e) => setRegisterForm({ ...registerForm, street: e.target.value })}
                      className="auth-input"
                    />
                  </div>
                  <div className="auth-fields-row">
                    <div className="auth-field-group">
                      <label htmlFor="reg-city" className="auth-label">CITY</label>
                      <input
                        id="reg-city"
                        type="text"
                        placeholder="Mumbai"
                        value={registerForm.city}
                        onChange={(e) => setRegisterForm({ ...registerForm, city: e.target.value })}
                        className="auth-input"
                      />
                    </div>
                    <div className="auth-field-group">
                      <label htmlFor="reg-state" className="auth-label">STATE</label>
                      <input
                        id="reg-state"
                        type="text"
                        placeholder="Maharashtra"
                        value={registerForm.state}
                        onChange={(e) => setRegisterForm({ ...registerForm, state: e.target.value })}
                        className="auth-input"
                      />
                    </div>
                    <div className="auth-field-group">
                      <label htmlFor="reg-pincode" className="auth-label">PINCODE</label>
                      <input
                        id="reg-pincode"
                        type="text"
                        placeholder="400001"
                        value={registerForm.pincode}
                        onChange={(e) => setRegisterForm({ ...registerForm, pincode: e.target.value })}
                        className="auth-input"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary auth-submit-btn">
              {loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
            </button>

            <div className="auth-switch-footer">
              <span>Already have an account?</span>{' '}
              <button type="button" className="auth-text-link bold" onClick={() => switchView('login')}>
                Sign in
              </button>
            </div>
          </form>
        )}

        {/* VIEW 3: FORGOT PASSWORD (STEP 1) */}
        {authModalView === 'forgot' && (
          <form className="auth-form" onSubmit={handleForgotSubmit} noValidate>
            <div className="auth-field-group">
              <label htmlFor="forgot-email" className="auth-label">
                REGISTERED EMAIL ADDRESS <span className="req-star">*</span>
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                placeholder="athlete@pronutrition.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                className="auth-input"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary auth-submit-btn">
              {loading ? 'DISPATCHING CODE...' : 'SEND VERIFICATION CODE'}
            </button>

            <div className="auth-switch-footer">
              <button type="button" className="auth-text-link" onClick={() => switchView('login')}>
                ← Return to Sign In
              </button>
            </div>
          </form>
        )}

        {/* VIEW 4: VERIFY OTP (STEP 2) */}
        {authModalView === 'verify-otp' && (
          <form className="auth-form" onSubmit={handleVerifyOtpSubmit} noValidate>
            <div className="auth-field-group">
              <div className="auth-label-row">
                <label htmlFor="otp-input" className="auth-label">
                  6-DIGIT VERIFICATION CODE <span className="req-star">*</span>
                </label>
                <button
                  type="button"
                  className="auth-text-link"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleResendOtp}
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                </button>
              </div>
              <input
                id="otp-input"
                type="text"
                required
                maxLength={6}
                pattern="\d{6}"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                className="auth-input auth-otp-input"
              />
            </div>

            <button type="submit" disabled={loading || otpCode.length !== 6} className="btn-primary auth-submit-btn">
              {loading ? 'VERIFYING CODE...' : 'VERIFY & PROCEED'}
            </button>

            <div className="auth-switch-footer">
              <button
                type="button"
                className="auth-text-link"
                onClick={() => switchView('forgot')}
              >
                ← Use a different email
              </button>
            </div>
          </form>
        )}

        {/* VIEW 5: RESET PASSWORD (STEP 3) */}
        {authModalView === 'reset-password' && (
          <form className="auth-form" onSubmit={handleResetPasswordSubmit} noValidate>
            <div className="auth-field-group">
              <label htmlFor="reset-new-password" className="auth-label">
                NEW PASSWORD (MIN 6 CHARACTERS) <span className="req-star">*</span>
              </label>
              <div className="auth-password-wrapper">
                <input
                  id="reset-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="auth-input auth-password-input"
                />
                <button
                  type="button"
                  className="auth-pwd-toggle"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? "Hide password" : "Show password"}
                >
                  {showNewPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="auth-field-group">
              <label htmlFor="reset-confirm-password" className="auth-label">
                CONFIRM NEW PASSWORD <span className="req-star">*</span>
              </label>
              <input
                id="reset-confirm-password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="auth-input"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary auth-submit-btn">
              {loading ? 'UPDATING PASSWORD...' : 'UPDATE PASSWORD'}
            </button>
          </form>
        )}

        {/* VIEW 6: AUTHENTICATED PROFILE SUMMARY */}
        {authModalView === 'profile' && user && (
          <div className="auth-profile-card">
            <div className="auth-profile-avatar-row">
              <div className="auth-profile-avatar">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="auth-profile-avatar-meta">
                <h3 className="auth-profile-name">{user.name}</h3>
                <span className="auth-profile-email">{user.email}</span>
                <span className="auth-profile-role-pill">{user.role?.toUpperCase() || 'CUSTOMER'}</span>
              </div>
            </div>

            <div className="auth-profile-details-grid">
              <div className="auth-profile-detail-item">
                <span className="profile-detail-lbl">MOBILE NUMBER</span>
                <span className="profile-detail-val">{user.mobile || 'Not provided'}</span>
              </div>

              <div className="auth-profile-detail-item">
                <span className="profile-detail-lbl">DEFAULT ADDRESS</span>
                <span className="profile-detail-val">
                  {user.address && (user.address.street || user.address.city)
                    ? `${user.address.street ? user.address.street + ', ' : ''}${user.address.city || ''} ${user.address.state || ''} ${user.address.pincode || ''}`
                    : 'No address saved yet'}
                </span>
              </div>

              <div className="auth-profile-detail-item">
                <span className="profile-detail-lbl">MEMBER SINCE</span>
                <span className="profile-detail-val">
                  {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Recent'}
                </span>
              </div>
            </div>

            <div className="auth-profile-actions">
              <button
                type="button"
                className="btn-secondary auth-logout-btn"
                disabled={loading}
                onClick={handleLogoutClick}
              >
                {loading ? 'LOGGING OUT...' : 'LOG OUT'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
