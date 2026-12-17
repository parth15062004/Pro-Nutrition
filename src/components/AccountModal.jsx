import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import * as userService from '../services/userService';
import * as orderService from '../services/orderService';

export default function AccountModal({
  isOpen,
  onClose,
  initialTab = 'profile',
  onShowToast
}) {
  const { user, isAuthenticated, refreshUser, logout } = useAuth();

  // Active Tab: 'profile' | 'addresses' | 'orders'
  const [activeTab, setActiveTab] = useState(initialTab);

  // Profile Form State
  const [profileForm, setProfileForm] = useState({
    name: '',
    mobile: ''
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // Saved Addresses State
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    isDefault: false
  });
  const [addressErrors, setAddressErrors] = useState({});
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressActionMsg, setAddressActionMsg] = useState('');

  // Orders State
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancellingOrderNumber, setCancellingOrderNumber] = useState(null);

  // Sync initial tab when opening
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setProfileError('');
      setProfileSuccess('');
      setAddressActionMsg('');
      setSelectedOrder(null);
    }
  }, [isOpen, initialTab]);

  // Sync profile form from user
  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        mobile: user.mobile || ''
      });
    }
  }, [user]);

  // Load Saved Addresses
  const loadAddresses = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingAddresses(true);
    try {
      const res = await userService.getAddresses();
      if (res && Array.isArray(res.addresses)) {
        setAddresses(res.addresses);
      }
    } catch (err) {
      console.warn('Could not load addresses:', err.message);
    } finally {
      setLoadingAddresses(false);
    }
  }, [isAuthenticated]);

  // Load Orders
  const loadOrders = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingOrders(true);
    try {
      const res = await orderService.getMyOrders();
      if (res && Array.isArray(res.orders)) {
        setOrders(res.orders);
      }
    } catch (err) {
      console.warn('Could not load orders:', err.message);
    } finally {
      setLoadingOrders(false);
    }
  }, [isAuthenticated]);

  // Fetch tab data on tab switch
  useEffect(() => {
    if (!isOpen || !isAuthenticated) return;
    if (activeTab === 'addresses') {
      loadAddresses();
    } else if (activeTab === 'orders') {
      loadOrders();
    }
  }, [isOpen, isAuthenticated, activeTab, loadAddresses, loadOrders]);

  // Escape key & body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedOrder) {
          setSelectedOrder(null);
        } else if (addressFormOpen) {
          setAddressFormOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('modal-open');

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [isOpen, selectedOrder, addressFormOpen, onClose]);

  if (!isOpen || !isAuthenticated) return null;

  // --- Handlers: Profile ---
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    const trimmedName = profileForm.name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setProfileError('Full name is required (at least 2 characters).');
      return;
    }

    const cleanPhone = profileForm.mobile.replace(/\D/g, '');
    if (profileForm.mobile && (cleanPhone.length < 10 || cleanPhone.length > 15)) {
      setProfileError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setProfileSaving(true);
    try {
      const res = await userService.updateProfile({
        name: trimmedName,
        mobile: cleanPhone
      });
      if (res && res.user) {
        setProfileSuccess('Profile updated successfully.');
        await refreshUser();
        if (onShowToast) onShowToast('Profile updated successfully', 'success');
      }
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  // --- Handlers: Addresses ---
  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      name: user?.name || '',
      phone: user?.mobile || '',
      street: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
      isDefault: addresses.length === 0
    });
    setAddressErrors({});
    setAddressFormOpen(true);
  };

  const handleOpenEditAddress = (addr) => {
    setEditingAddressId(addr._id);
    setAddressForm({
      name: addr.name || user?.name || '',
      phone: addr.phone || '',
      street: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      pincode: addr.pincode || '',
      country: addr.country || 'India',
      isDefault: addr.isDefault || false
    });
    setAddressErrors({});
    setAddressFormOpen(true);
  };

  const validateAddressForm = () => {
    const errors = {};
    const name = addressForm.name.trim();
    const phone = addressForm.phone.replace(/\D/g, '');
    const street = addressForm.street.trim();
    const city = addressForm.city.trim();
    const state = addressForm.state.trim();
    const pincode = addressForm.pincode.trim();

    if (!name || name.length < 2) errors.name = 'Recipient name is required (min 2 chars).';
    if (!phone || phone.length < 10 || phone.length > 15) errors.phone = 'Valid 10-digit contact number is required.';
    if (!street || street.length < 3) errors.street = 'Street address is required (min 3 chars).';
    if (!city || city.length < 2) errors.city = 'City is required (min 2 chars).';
    if (!state || state.length < 2) errors.state = 'State is required (min 2 chars).';
    if (!pincode || pincode.length < 4 || pincode.length > 10) errors.pincode = 'Valid postal PIN code is required.';

    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveAddressSubmit = async (e) => {
    e.preventDefault();
    if (!validateAddressForm()) return;

    setAddressSaving(true);
    setAddressActionMsg('');

    try {
      if (editingAddressId) {
        const res = await userService.updateAddress(editingAddressId, addressForm);
        if (res && res.addresses) {
          setAddresses(res.addresses);
          setAddressActionMsg('Address updated successfully.');
          setAddressFormOpen(false);
          await refreshUser();
          if (onShowToast) onShowToast('Address updated successfully', 'success');
        }
      } else {
        const res = await userService.addAddress(addressForm);
        if (res && res.addresses) {
          setAddresses(res.addresses);
          setAddressActionMsg('New address saved.');
          setAddressFormOpen(false);
          await refreshUser();
          if (onShowToast) onShowToast('Address saved successfully', 'success');
        }
      }
    } catch (err) {
      setAddressActionMsg(err.message || 'Failed to save address.');
    } finally {
      setAddressSaving(false);
    }
  };

  const handleDeleteAddress = async (addressId) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    try {
      const res = await userService.deleteAddress(addressId);
      if (res && res.addresses) {
        setAddresses(res.addresses);
        await refreshUser();
        if (onShowToast) onShowToast('Address deleted', 'info');
      }
    } catch (err) {
      alert(err.message || 'Could not delete address');
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    try {
      const res = await userService.setDefaultAddress(addressId);
      if (res && res.addresses) {
        setAddresses(res.addresses);
        await refreshUser();
        if (onShowToast) onShowToast('Default address updated', 'success');
      }
    } catch (err) {
      alert(err.message || 'Could not set default address');
    }
  };

  // --- Handlers: Orders & Cancellation ---
  const handleCancelOrder = async (orderNumber) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel order ${orderNumber}? Restocked items will return to inventory.`
    );
    if (!confirmed) return;

    setCancellingOrderNumber(orderNumber);

    try {
      const res = await orderService.cancelOrder(orderNumber);
      if (res && res.order) {
        // Update order in list
        setOrders((prev) =>
          prev.map((o) => (o.orderNumber === orderNumber ? res.order : o))
        );
        // If details modal is open for this order, update it too
        if (selectedOrder && selectedOrder.orderNumber === orderNumber) {
          setSelectedOrder(res.order);
        }
        if (onShowToast) {
          onShowToast(`Order ${orderNumber} cancelled successfully`, 'info');
        }
      }
    } catch (err) {
      alert(err.message || 'Failed to cancel order.');
    } finally {
      setCancellingOrderNumber(null);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-dashboard-title"
    >
      <div className="modal-dialog account-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Modal Close Button */}
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close account dashboard"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Dashboard Shell: Sidebar Nav & Content Area */}
        <div className="account-dashboard-shell">
          {/* Left Sidebar Navigation */}
          <aside className="account-sidebar">
            <div className="account-user-card">
              <div className="account-avatar-large">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="account-user-info">
                <h3 className="account-user-name">{user.name}</h3>
                <span className="account-user-email">{user.email}</span>
                <span className="account-role-tag">{user.role?.toUpperCase() || 'ATHLETE'}</span>
              </div>
            </div>

            <nav className="account-nav-list" aria-label="Account navigation">
              <button
                type="button"
                className={`account-nav-btn ${activeTab === 'profile' ? 'is-active' : ''}`}
                onClick={() => { setActiveTab('profile'); setSelectedOrder(null); }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <span>My Profile</span>
              </button>

              <button
                type="button"
                className={`account-nav-btn ${activeTab === 'addresses' ? 'is-active' : ''}`}
                onClick={() => { setActiveTab('addresses'); setSelectedOrder(null); }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>Saved Addresses</span>
                {addresses.length > 0 && <span className="nav-pill-count">{addresses.length}</span>}
              </button>

              <button
                type="button"
                className={`account-nav-btn ${activeTab === 'orders' ? 'is-active' : ''}`}
                onClick={() => { setActiveTab('orders'); setSelectedOrder(null); }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
                <span>My Orders</span>
                {orders.length > 0 && <span className="nav-pill-count">{orders.length}</span>}
              </button>
            </nav>

            <div className="account-sidebar-footer">
              <button
                type="button"
                className="btn-secondary account-logout-btn"
                onClick={async () => {
                  await logout();
                  onClose();
                  if (onShowToast) onShowToast('Signed out successfully', 'info');
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Sign Out</span>
              </button>
            </div>
          </aside>

          {/* Right Main Content Area */}
          <main className="account-main-content">
            {/* =========================================================
                TAB 1: MY PROFILE
                ========================================================= */}
            {activeTab === 'profile' && (
              <div className="account-pane">
                <div className="pane-header">
                  <span className="pane-kicker">ATHLETE PROFILE</span>
                  <h2 id="account-dashboard-title" className="pane-title">Personal Details</h2>
                  <p className="pane-subtitle">Manage your name, contact phone, and account credentials.</p>
                </div>

                {profileSuccess && (
                  <div className="auth-alert auth-alert-success" role="alert">
                    <span>✓ {profileSuccess}</span>
                  </div>
                )}

                {profileError && (
                  <div className="auth-alert auth-alert-error" role="alert">
                    <span>{profileError}</span>
                  </div>
                )}

                <form onSubmit={handleProfileSubmit} className="profile-edit-form" noValidate>
                  <div className="form-group">
                    <div className="form-label-row">
                      <label htmlFor="profile-email" className="input-label">
                        Email Address
                      </label>
                      <span className="badge-locked">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="badge-icon" aria-hidden="true">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        SECURED &amp; VERIFIED
                      </span>
                    </div>
                    <input
                      id="profile-email"
                      type="email"
                      className="text-input"
                      value={user.email}
                      disabled
                    />
                    <span className="field-hint-text">
                      Email address is locked to your account for identity and security protection.
                    </span>
                  </div>

                  <div className="form-group">
                    <label htmlFor="profile-name" className="input-label">
                      Full Name <span className="required-star">*</span>
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      className="text-input"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                      disabled={profileSaving}
                      placeholder="Your full name"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="profile-mobile" className="input-label">
                      Mobile Phone Number
                    </label>
                    <input
                      id="profile-mobile"
                      type="tel"
                      className="text-input"
                      value={profileForm.mobile}
                      onChange={(e) => setProfileForm((prev) => ({ ...prev, mobile: e.target.value }))}
                      disabled={profileSaving}
                      placeholder="10-digit mobile number"
                    />
                    <span className="field-hint-text">Used for Cash on Delivery delivery updates and courier dispatch.</span>
                  </div>

                  <div className="profile-meta-block">
                    <div className="meta-item">
                      <span className="meta-label">MEMBER STATUS</span>
                      <span className="meta-val meta-status-val">
                        <span className="status-indicator-dot" aria-hidden="true"></span>
                        Active Athlete
                      </span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">REGISTERED SINCE</span>
                      <span className="meta-val">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recent'}
                      </span>
                    </div>
                  </div>

                  <div className="profile-form-actions">
                    <button
                      type="submit"
                      className="btn-primary profile-save-btn"
                      disabled={profileSaving}
                    >
                      {profileSaving ? 'SAVING CHANGES...' : 'SAVE PROFILE CHANGES'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* =========================================================
                TAB 2: SAVED ADDRESSES
                ========================================================= */}
            {activeTab === 'addresses' && (
              <div className="account-pane">
                <div className="pane-header-with-action">
                  <div className="pane-header">
                    <span className="pane-kicker">DELIVERY ADDRESS BOOK</span>
                    <h2 className="pane-title">Saved Shipping Addresses</h2>
                    <p className="pane-subtitle">Manage multiple shipping addresses for fast, 1-click Cash on Delivery checkout.</p>
                  </div>

                  {!addressFormOpen && (
                    <button
                      type="button"
                      className="btn-primary add-addr-btn"
                      onClick={handleOpenAddAddress}
                    >
                      + ADD NEW ADDRESS
                    </button>
                  )}
                </div>

                {addressActionMsg && (
                  <div className="auth-alert auth-alert-success" role="alert">
                    <span>{addressActionMsg}</span>
                  </div>
                )}

                {/* Inline Address Creation / Editing Form */}
                {addressFormOpen && (
                  <div className="address-form-panel">
                    <div className="form-panel-header">
                      <h3 className="form-panel-title">
                        {editingAddressId ? 'Edit Shipping Address' : 'Add New Shipping Address'}
                      </h3>
                      <button
                        type="button"
                        className="btn-text form-cancel-btn"
                        onClick={() => setAddressFormOpen(false)}
                      >
                        Cancel
                      </button>
                    </div>

                    <form onSubmit={handleSaveAddressSubmit} noValidate>
                      <div className="form-row form-row-2">
                        <div className="form-group">
                          <label htmlFor="addr-name" className="input-label">
                            Recipient Name <span className="required-star">*</span>
                          </label>
                          <input
                            id="addr-name"
                            type="text"
                            className={`text-input ${addressErrors.name ? 'is-invalid' : ''}`}
                            value={addressForm.name}
                            onChange={(e) => setAddressForm((prev) => ({ ...prev, name: e.target.value }))}
                            placeholder="John Doe"
                          />
                          {addressErrors.name && <span className="field-error-text">{addressErrors.name}</span>}
                        </div>

                        <div className="form-group">
                          <label htmlFor="addr-phone" className="input-label">
                            Contact Phone Number <span className="required-star">*</span>
                          </label>
                          <input
                            id="addr-phone"
                            type="tel"
                            className={`text-input ${addressErrors.phone ? 'is-invalid' : ''}`}
                            value={addressForm.phone}
                            onChange={(e) => setAddressForm((prev) => ({ ...prev, phone: e.target.value }))}
                            placeholder="10-digit mobile number"
                          />
                          {addressErrors.phone && <span className="field-error-text">{addressErrors.phone}</span>}
                        </div>
                      </div>

                      <div className="form-group">
                        <label htmlFor="addr-street" className="input-label">
                          Street Address / Flat / Floor <span className="required-star">*</span>
                        </label>
                        <input
                          id="addr-street"
                          type="text"
                          className={`text-input ${addressErrors.street ? 'is-invalid' : ''}`}
                          value={addressForm.street}
                          onChange={(e) => setAddressForm((prev) => ({ ...prev, street: e.target.value }))}
                          placeholder="Flat 4B, Olympia Residency, MG Road"
                        />
                        {addressErrors.street && <span className="field-error-text">{addressErrors.street}</span>}
                      </div>

                      <div className="form-row form-row-2">
                        <div className="form-group">
                          <label htmlFor="addr-city" className="input-label">
                            City <span className="required-star">*</span>
                          </label>
                          <input
                            id="addr-city"
                            type="text"
                            className={`text-input ${addressErrors.city ? 'is-invalid' : ''}`}
                            value={addressForm.city}
                            onChange={(e) => setAddressForm((prev) => ({ ...prev, city: e.target.value }))}
                            placeholder="Bengaluru"
                          />
                          {addressErrors.city && <span className="field-error-text">{addressErrors.city}</span>}
                        </div>

                        <div className="form-group">
                          <label htmlFor="addr-state" className="input-label">
                            State <span className="required-star">*</span>
                          </label>
                          <input
                            id="addr-state"
                            type="text"
                            className={`text-input ${addressErrors.state ? 'is-invalid' : ''}`}
                            value={addressForm.state}
                            onChange={(e) => setAddressForm((prev) => ({ ...prev, state: e.target.value }))}
                            placeholder="Karnataka"
                          />
                          {addressErrors.state && <span className="field-error-text">{addressErrors.state}</span>}
                        </div>
                      </div>

                      <div className="form-row form-row-2">
                        <div className="form-group">
                          <label htmlFor="addr-pincode" className="input-label">
                            PIN Code <span className="required-star">*</span>
                          </label>
                          <input
                            id="addr-pincode"
                            type="text"
                            className={`text-input ${addressErrors.pincode ? 'is-invalid' : ''}`}
                            value={addressForm.pincode}
                            onChange={(e) => setAddressForm((prev) => ({ ...prev, pincode: e.target.value }))}
                            placeholder="560100"
                            maxLength="10"
                          />
                          {addressErrors.pincode && <span className="field-error-text">{addressErrors.pincode}</span>}
                        </div>

                        <div className="form-group">
                          <label htmlFor="addr-country" className="input-label">Country</label>
                          <input id="addr-country" type="text" className="text-input" value="India" disabled />
                        </div>
                      </div>

                      <div className="form-group checkbox-group">
                        <label className="checkbox-label">
                          <input
                            type="checkbox"
                            checked={addressForm.isDefault}
                            onChange={(e) => setAddressForm((prev) => ({ ...prev, isDefault: e.target.checked }))}
                          />
                          <span>Set as my default shipping address</span>
                        </label>
                      </div>

                      <div className="panel-actions">
                        <button
                          type="submit"
                          className="btn-primary"
                          disabled={addressSaving}
                        >
                          {addressSaving ? 'SAVING ADDRESS...' : 'SAVE ADDRESS'}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setAddressFormOpen(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Addresses List Display */}
                {loadingAddresses ? (
                  <div className="account-loading-box">
                    <span className="spinner-icon">⏳</span>
                    <span>Loading saved addresses...</span>
                  </div>
                ) : addresses.length === 0 ? (
                  <div className="account-empty-state">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <h3 className="empty-title">No Saved Addresses</h3>
                    <p className="empty-text">Save your primary delivery locations to accelerate your COD checkout process.</p>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleOpenAddAddress}
                    >
                      ADD YOUR FIRST ADDRESS
                    </button>
                  </div>
                ) : (
                  <div className="addresses-cards-grid">
                    {addresses.map((addr) => (
                      <div key={addr._id} className={`address-card ${addr.isDefault ? 'is-default' : ''}`}>
                        <div className="address-card-header">
                          <span className="address-card-recipient">{addr.name || user.name}</span>
                          {addr.isDefault && <span className="badge-default-addr">DEFAULT</span>}
                        </div>
                        <p className="address-card-street">{addr.street}</p>
                        <p className="address-card-location">
                          {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                        <p className="address-card-country">{addr.country || 'India'}</p>
                        <span className="address-card-phone">Mobile: {addr.phone}</span>

                        <div className="address-card-actions">
                          {!addr.isDefault && (
                            <button
                              type="button"
                              className="btn-text-link make-default-btn"
                              onClick={() => handleSetDefaultAddress(addr._id)}
                            >
                              Set as Default
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-text-link edit-addr-btn"
                            onClick={() => handleOpenEditAddress(addr)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-text-link delete-addr-btn"
                            onClick={() => handleDeleteAddress(addr._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* =========================================================
                TAB 3: MY ORDERS
                ========================================================= */}
            {activeTab === 'orders' && (
              <div className="account-pane">
                {selectedOrder ? (
                  /* SUB-VIEW: SPECIFIC ORDER DETAILS */
                  <div className="order-details-pane">
                    <div className="order-details-nav">
                      <button
                        type="button"
                        className="btn-text back-orders-btn"
                        onClick={() => setSelectedOrder(null)}
                      >
                        ← Back to all orders
                      </button>
                    </div>

                    <div className="order-details-header">
                      <div>
                        <span className="pane-kicker">ORDER SPECIFICATION</span>
                        <h2 className="pane-title">{selectedOrder.orderNumber}</h2>
                        <span className="order-placed-date">
                          Placed on {new Date(selectedOrder.createdAt).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <div className="order-status-badge-wrap">
                        <span className={`order-status-pill status-${selectedOrder.status}`}>
                          {selectedOrder.status?.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Order Details Status Timeline */}
                    <div className="order-timeline-box">
                      <div className="timeline-step is-complete">
                        <span className="step-circle">✓</span>
                        <div className="step-content">
                          <span className="step-title">Order Placed</span>
                          <span className="step-time">
                            {new Date(selectedOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {selectedOrder.status === 'cancelled' ? (
                        <div className="timeline-step is-cancelled">
                          <span className="step-circle step-cancelled">✕</span>
                          <div className="step-content">
                            <span className="step-title">Order Cancelled</span>
                            <span className="step-time">
                              {selectedOrder.cancelledAt
                                ? new Date(selectedOrder.cancelledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                : 'Inventory Restored'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className={`timeline-step ${['processing', 'shipped', 'delivered'].includes(selectedOrder.status) ? 'is-complete' : 'is-pending'}`}>
                            <span className="step-circle">{['processing', 'shipped', 'delivered'].includes(selectedOrder.status) ? '✓' : '2'}</span>
                            <div className="step-content">
                              <span className="step-title">Preparation & Packaging</span>
                              <span className="step-time">Facility Dispatch</span>
                            </div>
                          </div>

                          <div className={`timeline-step ${['shipped', 'delivered'].includes(selectedOrder.status) ? 'is-complete' : 'is-pending'}`}>
                            <span className="step-circle">{['shipped', 'delivered'].includes(selectedOrder.status) ? '✓' : '3'}</span>
                            <div className="step-content">
                              <span className="step-title">Courier In-Transit</span>
                              <span className="step-time">Surface Delivery</span>
                            </div>
                          </div>

                          <div className={`timeline-step ${selectedOrder.status === 'delivered' ? 'is-complete' : 'is-pending'}`}>
                            <span className="step-circle">{selectedOrder.status === 'delivered' ? '✓' : '4'}</span>
                            <div className="step-content">
                              <span className="step-title">Delivered & Collected</span>
                              <span className="step-time">Cash Received</span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Ordered Items Breakdown */}
                    <div className="order-items-detail-card">
                      <h4 className="detail-card-heading">Purchased Items ({selectedOrder.items?.length || 0})</h4>
                      <div className="order-items-table">
                        {selectedOrder.items?.map((item) => (
                          <div key={item._id || item.variantSku} className="order-table-row">
                            <div className="table-row-info">
                              <span className="row-product-name">{item.name}</span>
                              <span className="row-product-sku">
                                SKU: {item.variantSku} • Flavor: {item.flavor} {item.size ? `• Size: ${item.size}` : ''}
                              </span>
                            </div>
                            <div className="table-row-pricing">
                              <span className="row-product-qty">Qty: {item.quantity} × ₹{item.price?.toLocaleString()}</span>
                              <span className="row-product-total">₹{item.lineTotal?.toLocaleString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Totals Summary */}
                      <div className="order-detail-totals">
                        <div className="detail-totals-row">
                          <span>Subtotal</span>
                          <span>₹{selectedOrder.subtotal?.toLocaleString()}</span>
                        </div>
                        <div className="detail-totals-row">
                          <span>Delivery Fee</span>
                          <span>{selectedOrder.shippingFee === 0 ? 'FREE' : `₹${selectedOrder.shippingFee}`}</span>
                        </div>
                        <div className="detail-totals-row detail-grand-total">
                          <span>Total Payable upon Arrival</span>
                          <span>₹{selectedOrder.total?.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Shipping Address Snapshot Used for this Order */}
                    <div className="order-address-snapshot-card">
                      <h4 className="detail-card-heading">Shipping Address Snapshot</h4>
                      <p className="snapshot-name">{selectedOrder.shippingAddress?.name}</p>
                      <p className="snapshot-address">
                        {selectedOrder.shippingAddress?.street}, {selectedOrder.shippingAddress?.city},{' '}
                        {selectedOrder.shippingAddress?.state} - {selectedOrder.shippingAddress?.pincode}
                      </p>
                      <p className="snapshot-country">{selectedOrder.shippingAddress?.country || 'India'}</p>
                      <p className="snapshot-phone">Contact Phone: {selectedOrder.shippingAddress?.phone}</p>
                      <span className="snapshot-note">
                        ✓ Address locked at time of order creation. Future changes to your saved addresses will not affect this shipment.
                      </span>
                    </div>

                    {/* Cancellation Section */}
                    {['placed', 'processing'].includes(selectedOrder.status) && (
                      <div className="order-cancel-section">
                        <div className="cancel-notice">
                          <strong>Order Cancellation Available</strong>
                          <p>
                            You may cancel this Cash on Delivery order while it is in the placed or processing stage. Inventory will be automatically restored to our warehouse.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn-danger cancel-order-btn"
                          disabled={cancellingOrderNumber === selectedOrder.orderNumber}
                          onClick={() => handleCancelOrder(selectedOrder.orderNumber)}
                        >
                          {cancellingOrderNumber === selectedOrder.orderNumber
                            ? 'CANCELLING ORDER...'
                            : 'CANCEL THIS ORDER'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  /* ORDERS LIST */
                  <div>
                    <div className="pane-header">
                      <span className="pane-kicker">ATHLETE ORDER HISTORY</span>
                      <h2 className="pane-title">My Orders</h2>
                      <p className="pane-subtitle">Track, review, and manage your Cash on Delivery nutrition orders.</p>
                    </div>

                    {loadingOrders ? (
                      <div className="account-loading-box">
                        <span className="spinner-icon">⏳</span>
                        <span>Retrieving order records...</span>
                      </div>
                    ) : orders.length === 0 ? (
                      <div className="account-empty-state">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                          <line x1="3" y1="6" x2="21" y2="6" />
                          <path d="M16 10a4 4 0 01-8 0" />
                        </svg>
                        <h3 className="empty-title">No Orders Placed Yet</h3>
                        <p className="empty-text">Your order history is empty. Explore our scientifically calibrated formulations to fuel your performance.</p>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={onClose}
                        >
                          START SHOPPING
                        </button>
                      </div>
                    ) : (
                      <div className="orders-cards-list">
                        {orders.map((ord) => (
                          <div key={ord._id} className="order-summary-card">
                            <div className="order-card-header">
                              <div className="header-meta">
                                <span className="order-card-num">{ord.orderNumber}</span>
                                <span className="order-card-date">
                                  {new Date(ord.createdAt).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric'
                                  })}
                                </span>
                              </div>
                              <div className="header-status">
                                <span className={`order-status-pill status-${ord.status}`}>
                                  {ord.status?.toUpperCase()}
                                </span>
                              </div>
                            </div>

                            <div className="order-card-body">
                              <div className="order-card-items-preview">
                                {ord.items?.map((it, idx) => (
                                  <span key={idx} className="order-item-snippet">
                                    {it.quantity}× {it.name} ({it.flavor})
                                  </span>
                                ))}
                              </div>
                              <div className="order-card-totals">
                                <span className="order-card-payable">Total: ₹{ord.total?.toLocaleString()}</span>
                                <span className="order-card-method">Cash on Delivery</span>
                              </div>
                            </div>

                            <div className="order-card-footer">
                              <button
                                type="button"
                                className="btn-secondary view-order-btn"
                                onClick={() => setSelectedOrder(ord)}
                              >
                                VIEW DETAILS & TIMELINE
                              </button>

                              {['placed', 'processing'].includes(ord.status) && (
                                <button
                                  type="button"
                                  className="btn-text-danger card-cancel-btn"
                                  disabled={cancellingOrderNumber === ord.orderNumber}
                                  onClick={() => handleCancelOrder(ord.orderNumber)}
                                >
                                  {cancellingOrderNumber === ord.orderNumber ? 'Cancelling...' : 'Cancel Order'}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
