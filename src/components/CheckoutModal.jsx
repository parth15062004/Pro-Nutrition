import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import * as orderService from '../services/orderService';
import * as userService from '../services/userService';

const FREE_SHIPPING_THRESHOLD = 1999;
const STANDARD_SHIPPING_FEE = 99;

/**
 * Generates a stable UUID v4 for request idempotency.
 */
function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'chk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);
}

export default function CheckoutModal({
  isOpen,
  onClose,
  onOpenAuth,
  onShowToast
}) {
  const { user, isAuthenticated } = useAuth();
  const { cartItems, subtotal, refreshCart } = useCart();

  // Saved Addresses State
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressMode, setSelectedAddressMode] = useState('saved'); // 'saved' or 'custom'
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [_loadingAddresses, setLoadingAddresses] = useState(false);

  // Form State
  const [shippingAddress, setShippingAddress] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India'
  });

  // Client validation errors
  const [validationErrors, setValidationErrors] = useState({});

  // Status & Confirmation State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // Stable Idempotency Key Ref
  const idempotencyKeyRef = useRef(null);

  // Initialize or reset idempotency key when opening checkout modal
  useEffect(() => {
    if (isOpen && !confirmedOrder) {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = generateIdempotencyKey();
      }
    }
  }, [isOpen, confirmedOrder]);

  // Load saved addresses when authenticated and modal is open
  useEffect(() => {
    if (isOpen && isAuthenticated) {
      setLoadingAddresses(true);
      userService.getAddresses()
        .then((res) => {
          if (res && Array.isArray(res.addresses) && res.addresses.length > 0) {
            setSavedAddresses(res.addresses);
            const defaultAddr = res.addresses.find((a) => a.isDefault) || res.addresses[0];
            setSelectedAddressId(defaultAddr._id);
            setSelectedAddressMode('saved');
            setShippingAddress({
              name: defaultAddr.name || user?.name || '',
              phone: defaultAddr.phone || user?.mobile || '',
              street: defaultAddr.street || '',
              city: defaultAddr.city || '',
              state: defaultAddr.state || '',
              pincode: defaultAddr.pincode || '',
              country: defaultAddr.country || 'India'
            });
            // Rotate key for newly populated address
            idempotencyKeyRef.current = generateIdempotencyKey();
          } else {
            setSavedAddresses([]);
            setSelectedAddressMode('custom');
            // Pre-fill user profile details if available
            setShippingAddress({
              name: user?.name || '',
              phone: user?.mobile || '',
              street: user?.address?.street || '',
              city: user?.address?.city || '',
              state: user?.address?.state || '',
              pincode: user?.address?.pincode || '',
              country: 'India'
            });
          }
        })
        .catch((err) => {
          console.warn('Could not load saved addresses:', err.message);
          setSelectedAddressMode('custom');
          setShippingAddress({
            name: user?.name || '',
            phone: user?.mobile || '',
            street: user?.address?.street || '',
            city: user?.address?.city || '',
            state: user?.address?.state || '',
            pincode: user?.address?.pincode || '',
            country: 'India'
          });
        })
        .finally(() => {
          setLoadingAddresses(false);
        });
    }
  }, [isOpen, isAuthenticated, user]);

  // Preflight check: Recovery from lost response / browser refresh
  useEffect(() => {
    if (isOpen && isAuthenticated && !confirmedOrder) {
      try {
        const pendingKey = sessionStorage.getItem('pronutrition_pending_checkout_key');
        if (pendingKey) {
          orderService.getMyOrders().then((res) => {
            if (res && Array.isArray(res.orders)) {
              const matchedOrder = res.orders.find((o) => o.idempotencyKey === pendingKey);
              if (matchedOrder) {
                setConfirmedOrder(matchedOrder);
                sessionStorage.removeItem('pronutrition_pending_checkout_key');
                refreshCart();
              }
            }
          }).catch(() => {});
        }
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
  }, [isOpen, isAuthenticated, confirmedOrder, refreshCart]);

  const handleModalClose = () => {
    if (isSubmitting) return;
    setErrorMessage('');
    setValidationErrors({});
    if (confirmedOrder) {
      setConfirmedOrder(null);
      idempotencyKeyRef.current = null;
      try {
        sessionStorage.removeItem('pronutrition_pending_checkout_key');
      } catch {
        // ignore
      }
    }
    onClose();
  };

  // Lock body scroll and Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        handleModalClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('modal-open');

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [isOpen, isSubmitting]);

  // When selecting a saved address
  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressMode('saved');
    setSelectedAddressId(addr._id);
    setShippingAddress({
      name: addr.name || user?.name || '',
      phone: addr.phone || user?.mobile || '',
      street: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      pincode: addr.pincode || '',
      country: addr.country || 'India'
    });
    setValidationErrors({});
    setErrorMessage('');
    // New logical attempt: rotate idempotency key
    idempotencyKeyRef.current = generateIdempotencyKey();
  };

  // When switching to custom one-time address
  const handleSelectCustomMode = () => {
    setSelectedAddressMode('custom');
    setSelectedAddressId(null);
    setShippingAddress({
      name: user?.name || '',
      phone: user?.mobile || '',
      street: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India'
    });
    setValidationErrors({});
    setErrorMessage('');
    // New logical attempt: rotate idempotency key
    idempotencyKeyRef.current = generateIdempotencyKey();
  };

  const handleInputChange = (field, value) => {
    setShippingAddress((prev) => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: '' }));
    }
    setErrorMessage('');
    // Any manual change modifies the payload: rotate idempotency key
    idempotencyKeyRef.current = generateIdempotencyKey();
  };

  /**
   * Client-side validation for address form fields
   */
  const validateForm = () => {
    const errors = {};
    const name = shippingAddress.name.trim();
    const phone = shippingAddress.phone.replace(/\D/g, '');
    const street = shippingAddress.street.trim();
    const city = shippingAddress.city.trim();
    const state = shippingAddress.state.trim();
    const pincode = shippingAddress.pincode.trim();

    if (!name || name.length < 2) {
      errors.name = 'Please enter your full name (at least 2 characters).';
    }

    if (!phone || phone.length < 10 || phone.length > 15) {
      errors.phone = 'Please enter a valid 10-digit mobile number.';
    }

    if (!street || street.length < 3) {
      errors.street = 'Please enter complete delivery street address.';
    }

    if (!city || city.length < 2) {
      errors.city = 'Please enter delivery city.';
    }

    if (!state || state.length < 2) {
      errors.state = 'Please enter delivery state.';
    }

    if (!pincode || pincode.length < 4 || pincode.length > 10) {
      errors.pincode = 'Please enter valid postal PIN code.';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Form submission handler
   */
  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isAuthenticated) {
      if (onOpenAuth) onOpenAuth('login');
      return;
    }

    if (cartItems.length === 0) {
      setErrorMessage('Your shopping cart is empty. Please add items before checking out.');
      return;
    }

    if (!validateForm()) {
      return;
    }

    // Ensure stable key
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
    const stableKey = idempotencyKeyRef.current;

    // Track active key in sessionStorage for refresh recovery
    try {
      sessionStorage.setItem('pronutrition_pending_checkout_key', stableKey);
    } catch {
      // ignore
    }

    setIsSubmitting(true);

    try {
      const response = await orderService.createOrder({
        shippingAddress: {
          name: shippingAddress.name.trim(),
          phone: shippingAddress.phone.trim(),
          street: shippingAddress.street.trim(),
          city: shippingAddress.city.trim(),
          state: shippingAddress.state.trim(),
          pincode: shippingAddress.pincode.trim(),
          country: (shippingAddress.country || 'India').trim()
        },
        idempotencyKey: stableKey
      });

      if (response && response.order) {
        setConfirmedOrder(response.order);
        try {
          sessionStorage.removeItem('pronutrition_pending_checkout_key');
        } catch {
          // ignore
        }
        // Refresh authenticated cart so Navbar counter and CartDrawer reflect emptied server cart
        try {
          await refreshCart();
        } catch (refreshErr) {
          console.warn('Could not refresh cart counter after order:', refreshErr.message);
        }
        if (onShowToast) {
          onShowToast('Order placed successfully via Cash on Delivery!', 'success');
        }
      } else {
        throw new Error('Unexpected response envelope from order service.');
      }
    } catch (err) {
      console.error('Checkout error:', err);

      if (err.status === 401) {
        setErrorMessage('Your session has expired. Please sign in to complete your order.');
        if (onOpenAuth) onOpenAuth('login');
      } else if (err.status === 409) {
        setErrorMessage('A checkout request is already processing. Please wait a moment.');
      } else if (err.status === 422) {
        // Mismatched payload hash; generate new key and allow re-attempt
        idempotencyKeyRef.current = generateIdempotencyKey();
        setErrorMessage('Checkout details were updated. Please submit again.');
      } else {
        // Check if error was a network timeout where the order actually got created
        try {
          const myOrders = await orderService.getMyOrders();
          const existing = myOrders.orders?.find((o) => o.idempotencyKey === stableKey);
          if (existing) {
            setConfirmedOrder(existing);
            try {
              sessionStorage.removeItem('pronutrition_pending_checkout_key');
            } catch {
              // ignore
            }
            await refreshCart();
            return;
          }
        } catch {
          // Fall through to display direct error
        }

        setErrorMessage(err.message || 'Unable to place order. Please check your connection and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  // Authoritative calculations
  const calculatedShipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const calculatedTotal = subtotal + calculatedShipping;

  return (
    <div
      className="modal-backdrop"
      onClick={handleModalClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="modal-dialog checkout-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Modal Close Button */}
        <button
          type="button"
          className="modal-close-btn"
          onClick={handleModalClose}
          aria-label="Close checkout window"
          disabled={isSubmitting}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* -------------------------------------------------------------
            VIEW A: CONFIRMED ORDER STATE
            ------------------------------------------------------------- */}
        {confirmedOrder ? (
          <div className="checkout-success-container">
            <div className="checkout-success-badge">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <span className="checkout-kicker">CASH ON DELIVERY CONFIRMED</span>
            <h2 id="checkout-modal-title" className="checkout-success-title">
              ORDER PLACED SUCCESSFULLY
            </h2>
            <p className="checkout-success-subtitle">
              Thank you, <strong>{confirmedOrder.shippingAddress?.name || user?.name || 'Athlete'}</strong>. Your order has been placed and is being prepared.
            </p>

            {/* Order Identifiers Strip */}
            <div className="checkout-order-strip">
              <div className="order-strip-item">
                <span className="strip-label">ORDER NUMBER</span>
                <span className="strip-value order-num">{confirmedOrder.orderNumber}</span>
              </div>
              <div className="order-strip-item">
                <span className="strip-label">PAYMENT METHOD</span>
                <span className="strip-value">Cash on Delivery</span>
              </div>
              <div className="order-strip-item">
                <span className="strip-label">PAYMENT STATUS</span>
                <span className="strip-value status-unpaid">Collect on Delivery (Unpaid)</span>
              </div>
              <div className="order-strip-item">
                <span className="strip-label">ORDER STATUS</span>
                <span className="strip-value status-placed">{confirmedOrder.status?.toUpperCase() || 'PLACED'}</span>
              </div>
            </div>

            {/* Items Summary */}
            <div className="checkout-summary-box">
              <h4 className="checkout-box-title">PURCHASED PRODUCTS</h4>
              <div className="checkout-items-list">
                {confirmedOrder.items?.map((item) => (
                  <div key={item._id || item.variantSku} className="checkout-summary-item">
                    <div className="summary-item-info">
                      <span className="summary-item-name">{item.name}</span>
                      <span className="summary-item-variant">
                        Flavor: {item.flavor} {item.size && `• Size: ${item.size}`}
                      </span>
                    </div>
                    <div className="summary-item-calc">
                      <span className="summary-item-qty">Qty: {item.quantity}</span>
                      <span className="summary-item-price">₹{item.lineTotal?.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="checkout-totals-block">
                <div className="totals-row">
                  <span>Subtotal</span>
                  <span>₹{confirmedOrder.subtotal?.toLocaleString()}</span>
                </div>
                <div className="totals-row">
                  <span>Delivery Fee</span>
                  <span>{confirmedOrder.shippingFee === 0 ? 'FREE' : `₹${confirmedOrder.shippingFee}`}</span>
                </div>
                <div className="totals-row totals-total">
                  <span>Payable on Delivery</span>
                  <span>₹{confirmedOrder.total?.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Delivery Address Summary */}
            <div className="checkout-address-summary">
              <span className="address-summary-label">DELIVERING TO</span>
              <p className="address-summary-text">
                {confirmedOrder.shippingAddress?.street}, {confirmedOrder.shippingAddress?.city},{' '}
                {confirmedOrder.shippingAddress?.state} - {confirmedOrder.shippingAddress?.pincode}
              </p>
              <p className="address-summary-contact">
                Contact: {confirmedOrder.shippingAddress?.phone}
              </p>
            </div>

            <button
              type="button"
              className="btn-primary checkout-done-btn"
              onClick={handleModalClose}
            >
              CONTINUE SHOPPING
            </button>
          </div>
        ) : (
          /* -------------------------------------------------------------
              VIEW B: CHECKOUT FLOW (AUTHENTICATION, ADDRESS, REVIEW)
              ------------------------------------------------------------- */
          <div>
            {/* Modal Header */}
            <div className="checkout-modal-header">
              <span className="checkout-kicker">PRONUTRITION • CASH ON DELIVERY</span>
              <h2 id="checkout-modal-title" className="checkout-modal-title">
                EXPRESS CHECKOUT
              </h2>
              <p className="checkout-modal-sub">
                Review your items and enter your delivery address to place your order with Cash on Delivery.
              </p>
            </div>

            {/* Error Notification Alert */}
            {errorMessage && (
              <div className="auth-alert auth-alert-error" role="alert">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Guest Login Required State */}
            {!isAuthenticated ? (
              <div className="checkout-guest-prompt">
                <div className="guest-prompt-icon">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <h3 className="guest-prompt-title">ATHLETE SIGN IN REQUIRED</h3>
                <p className="guest-prompt-text">
                  Please sign in or create an athlete account to place your Cash on Delivery order. Your shopping cart will be automatically preserved.
                </p>
                <button
                  type="button"
                  className="btn-primary guest-auth-btn"
                  onClick={() => {
                    handleModalClose();
                    if (onOpenAuth) onOpenAuth('login');
                  }}
                >
                  SIGN IN OR REGISTER
                </button>
              </div>
            ) : (
              /* Authenticated Checkout Form */
              <form onSubmit={handleSubmitOrder} className="checkout-form" noValidate>
                <div className="checkout-grid">
                  {/* Left Column: Shipping Address */}
                  <div className="checkout-col checkout-address-col">
                    <h3 className="checkout-section-title">1. SHIPPING ADDRESS</h3>

                    {/* Saved Addresses Selector (if user has saved addresses) */}
                    {savedAddresses.length > 0 && (
                      <div className="checkout-saved-addresses-block">
                        <span className="saved-addr-heading">SELECT SAVED ADDRESS</span>
                        <div className="saved-addr-cards-grid">
                          {savedAddresses.map((addr) => (
                            <div
                              key={addr._id}
                              className={`saved-addr-card ${selectedAddressMode === 'saved' && selectedAddressId === addr._id ? 'is-selected' : ''}`}
                              onClick={() => handleSelectSavedAddress(addr)}
                            >
                              <div className="saved-addr-card-top">
                                <span className="saved-addr-name">{addr.name || user?.name}</span>
                                {addr.isDefault && <span className="badge-default-addr">DEFAULT</span>}
                              </div>
                              <p className="saved-addr-line">{addr.street}</p>
                              <p className="saved-addr-sub">
                                {addr.city}, {addr.state} - {addr.pincode}
                              </p>
                              <span className="saved-addr-phone">Phone: {addr.phone}</span>
                            </div>
                          ))}
                        </div>

                        <div className="checkout-address-mode-switch">
                          <button
                            type="button"
                            className={`addr-mode-btn ${selectedAddressMode === 'custom' ? 'is-active' : ''}`}
                            onClick={handleSelectCustomMode}
                          >
                            + Enter a different delivery address
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Custom Address Input Form */}
                    {(selectedAddressMode === 'custom' || savedAddresses.length === 0) && (
                      <div className="checkout-custom-addr-form">
                        {savedAddresses.length > 0 && (
                          <div className="custom-addr-header">
                            <span className="custom-addr-title">Enter New Delivery Address</span>
                          </div>
                        )}

                        <div className="form-row form-row-2">
                          <div className="form-group">
                            <label htmlFor="checkout-name" className="input-label">
                              Full Name <span className="required-star">*</span>
                            </label>
                            <input
                              id="checkout-name"
                              type="text"
                              className={`text-input ${validationErrors.name ? 'is-invalid' : ''}`}
                              placeholder="John Doe"
                              value={shippingAddress.name}
                              onChange={(e) => handleInputChange('name', e.target.value)}
                              disabled={isSubmitting}
                            />
                            {validationErrors.name && (
                              <span className="field-error-text">{validationErrors.name}</span>
                            )}
                          </div>

                          <div className="form-group">
                            <label htmlFor="checkout-phone" className="input-label">
                              Mobile Phone Number <span className="required-star">*</span>
                            </label>
                            <input
                              id="checkout-phone"
                              type="tel"
                              className={`text-input ${validationErrors.phone ? 'is-invalid' : ''}`}
                              placeholder="10-digit mobile number"
                              value={shippingAddress.phone}
                              onChange={(e) => handleInputChange('phone', e.target.value)}
                              disabled={isSubmitting}
                            />
                            {validationErrors.phone && (
                              <span className="field-error-text">{validationErrors.phone}</span>
                            )}
                          </div>
                        </div>

                        <div className="form-group">
                          <label htmlFor="checkout-street" className="input-label">
                            Street Address / Flat / Building <span className="required-star">*</span>
                          </label>
                          <input
                            id="checkout-street"
                            type="text"
                            className={`text-input ${validationErrors.street ? 'is-invalid' : ''}`}
                            placeholder="42 High Street, Apartment 3B"
                            value={shippingAddress.street}
                            onChange={(e) => handleInputChange('street', e.target.value)}
                            disabled={isSubmitting}
                          />
                          {validationErrors.street && (
                            <span className="field-error-text">{validationErrors.street}</span>
                          )}
                        </div>

                        <div className="form-row form-row-2">
                          <div className="form-group">
                            <label htmlFor="checkout-city" className="input-label">
                              City <span className="required-star">*</span>
                            </label>
                            <input
                              id="checkout-city"
                              type="text"
                              className={`text-input ${validationErrors.city ? 'is-invalid' : ''}`}
                              placeholder="Bengaluru"
                              value={shippingAddress.city}
                              onChange={(e) => handleInputChange('city', e.target.value)}
                              disabled={isSubmitting}
                            />
                            {validationErrors.city && (
                              <span className="field-error-text">{validationErrors.city}</span>
                            )}
                          </div>

                          <div className="form-group">
                            <label htmlFor="checkout-state" className="input-label">
                              State <span className="required-star">*</span>
                            </label>
                            <input
                              id="checkout-state"
                              type="text"
                              className={`text-input ${validationErrors.state ? 'is-invalid' : ''}`}
                              placeholder="Karnataka"
                              value={shippingAddress.state}
                              onChange={(e) => handleInputChange('state', e.target.value)}
                              disabled={isSubmitting}
                            />
                            {validationErrors.state && (
                              <span className="field-error-text">{validationErrors.state}</span>
                            )}
                          </div>
                        </div>

                        <div className="form-row form-row-2">
                          <div className="form-group">
                            <label htmlFor="checkout-pincode" className="input-label">
                              PIN Code <span className="required-star">*</span>
                            </label>
                            <input
                              id="checkout-pincode"
                              type="text"
                              className={`text-input ${validationErrors.pincode ? 'is-invalid' : ''}`}
                              placeholder="560102"
                              maxLength="10"
                              value={shippingAddress.pincode}
                              onChange={(e) => handleInputChange('pincode', e.target.value)}
                              disabled={isSubmitting}
                            />
                            {validationErrors.pincode && (
                              <span className="field-error-text">{validationErrors.pincode}</span>
                            )}
                          </div>

                          <div className="form-group">
                            <label htmlFor="checkout-country" className="input-label">
                              Country
                            </label>
                            <input
                              id="checkout-country"
                              type="text"
                              className="text-input"
                              value="India"
                              disabled
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Order Review & Payment Selection */}
                  <div className="checkout-col checkout-review-col">
                    <h3 className="checkout-section-title">2. ORDER REVIEW ({cartItems.reduce((acc, i) => acc + i.quantity, 0)} ITEMS)</h3>

                    <div className="checkout-cart-items">
                      {cartItems.map((item) => (
                        <div key={`${item.id}-${item.flavor}`} className="checkout-mini-item">
                          <div className="mini-item-details">
                            <span className="mini-item-name">{item.name}</span>
                            <span className="mini-item-variant">
                              Flavor: {item.flavor} • Qty: {item.quantity}
                            </span>
                          </div>
                          <span className="mini-item-price">
                            ₹{(item.price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Payment Method Badge */}
                    <div className="checkout-payment-box">
                      <div className="payment-method-header">
                        <span className="payment-radio-circle">●</span>
                        <div className="payment-method-text">
                          <span className="payment-method-name">Cash on Delivery (COD)</span>
                          <span className="payment-method-desc">Pay cash or UPI scan when package arrives at your door</span>
                        </div>
                      </div>
                      <div className="payment-method-badge">INCLUDED</div>
                    </div>

                    {/* Price Breakdown */}
                    <div className="checkout-pricing-summary">
                      <div className="pricing-row">
                        <span>Items Subtotal</span>
                        <span>₹{subtotal.toLocaleString()}</span>
                      </div>
                      <div className="pricing-row">
                        <span>Delivery Fee</span>
                        <span>
                          {calculatedShipping === 0 ? (
                            <span className="free-shipping-tag">FREE</span>
                          ) : (
                            `₹${calculatedShipping}`
                          )}
                        </span>
                      </div>
                      <div className="pricing-row grand-total-row">
                        <span>Total Payable</span>
                        <span className="grand-total-amount">₹{calculatedTotal.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Place Order CTA Button */}
                    <button
                      type="submit"
                      className="btn-primary checkout-submit-btn"
                      disabled={isSubmitting || cartItems.length === 0}
                    >
                      {isSubmitting ? 'PLACING COD ORDER...' : `PLACE COD ORDER • ₹${calculatedTotal.toLocaleString()}`}
                    </button>

                    <p className="checkout-guarantee-note">
                      ✓ Standard Formulation • Sealed Container • Cash on Delivery
                    </p>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
