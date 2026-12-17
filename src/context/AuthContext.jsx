import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import * as authService from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState("login");
  const [authModalEmail, setAuthModalEmail] = useState("");

  /**
   * Initializes CSRF token and checks existing session on application startup
   */
  const initializeAuth = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      // 1. Initialize CSRF token and cookie sync
      await authService.getCsrfToken().catch(() => {
        // Fallback to cookie if pre-existing
      });

      // 2. Fetch current user from session
      const currentUser = await authService.getMe();
      setUser(currentUser);
    } catch (err) {
      console.warn("Auth initialization notice:", err.message);
      // Expected unauthenticated response is treated as normal guest state
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  /**
   * Re-fetches the current user profile from the server
   */
  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
      return currentUser;
    } catch (err) {
      setUser(null);
      throw err;
    }
  }, []);

  /**
   * Logs in with email & password
   */
  const login = useCallback(async (credentials) => {
    setAuthError(null);
    const result = await authService.login(credentials);
    setUser(result.user);
    return result;
  }, []);

  /**
   * Registers a new account
   */
  const register = useCallback(async (payload) => {
    setAuthError(null);
    const result = await authService.register(payload);
    setUser(result.user);
    return result;
  }, []);

  /**
   * Logs out the user and destroys server session
   */
  const logout = useCallback(async () => {
    setAuthError(null);
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, []);

  /**
   * Logs out the user from all devices
   */
  const logoutAll = useCallback(async () => {
    setAuthError(null);
    try {
      await authService.logoutAll();
    } finally {
      setUser(null);
    }
  }, []);

  /**
   * Password recovery initiation
   */
  const forgotPassword = useCallback(async (email) => {
    setAuthError(null);
    return await authService.forgotPassword(email);
  }, []);

  /**
   * OTP verification
   */
  const verifyOtp = useCallback(async (email, otp) => {
    setAuthError(null);
    return await authService.verifyOtp(email, otp);
  }, []);

  /**
   * Password reset execution
   */
  const resetPassword = useCallback(async (email, newPassword) => {
    setAuthError(null);
    return await authService.resetPassword(email, newPassword);
  }, []);

  // Modal helpers
  const openAuthModal = useCallback((view = "login", initialEmail = "") => {
    setAuthModalView(view);
    if (initialEmail) {
      setAuthModalEmail(initialEmail);
    }
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    authLoading,
    authError,
    setAuthError,
    initializeAuth,
    refreshUser,
    login,
    register,
    logout,
    logoutAll,
    forgotPassword,
    verifyOtp,
    resetPassword,
    // Modal state & controls
    isAuthModalOpen,
    authModalView,
    authModalEmail,
    setAuthModalView,
    setAuthModalEmail,
    openAuthModal,
    closeAuthModal
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
