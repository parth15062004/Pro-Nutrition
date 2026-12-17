import React, { useEffect } from 'react';
import ProductImage from './ProductImage';

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  onExploreShop
}) {
  // Lock body scroll and handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('modal-open');

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const freeShippingThreshold = 1999;
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="drawer-title-group">
            <h2 id="cart-drawer-title" className="drawer-title">YOUR CART</h2>
            <span className="drawer-items-count">({cartItems.reduce((acc, i) => acc + i.quantity, 0)} items)</span>
          </div>

          <button
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            aria-label="Close cart drawer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Free Delivery Bar */}
        <div className="cart-shipping-bar">
          <div className="shipping-bar-text">
            {amountToFreeShipping > 0 ? (
              <span>Add <strong>₹{amountToFreeShipping.toLocaleString()}</strong> more for complimentary delivery</span>
            ) : (
              <span className="shipping-unlocked">✓ You have unlocked complimentary express delivery</span>
            )}
          </div>
          <div className="shipping-progress-track">
            <div 
              className="shipping-progress-fill" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Cart Item List */}
        <div className="drawer-body">
          {cartItems.length > 0 ? (
            <div className="cart-items-list">
              {cartItems.map((item) => (
                <div key={`${item.id}-${item.flavor}`} className="cart-item-card">
                  {/* Thumbnail Visual */}
                  <div className="cart-item-visual">
                    <ProductImage 
                      product={item}
                      visual={item.visual} 
                      flavor={item.flavor}
                      className="cart-item-render"
                    />
                  </div>

                  {/* Info & Controls */}
                  <div className="cart-item-details">
                    <div className="cart-item-header">
                      <div>
                        <h4 className="cart-item-title">{item.name}</h4>
                        <span className="cart-item-flavor">Flavor: {item.flavor}</span>
                      </div>
                      <button
                        type="button"
                        className="cart-remove-btn"
                        onClick={() => onRemoveItem(item.id, item.flavor)}
                        aria-label={`Remove ${item.name} from cart`}
                        title="Remove"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                        </svg>
                      </button>
                    </div>

                    <div className="cart-item-pricing-row">
                      {/* Quantity Stepper */}
                      <div className="cart-qty-stepper">
                        <button
                          type="button"
                          className="cart-qty-btn"
                          onClick={() => onUpdateQuantity(item.id, item.flavor, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="cart-qty-val">{item.quantity}</span>
                        <button
                          type="button"
                          className="cart-qty-btn"
                          onClick={() => onUpdateQuantity(item.id, item.flavor, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <div className="cart-item-total-price">
                        <span>₹{(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="cart-empty-container">
              <div className="cart-empty-icon">
                <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
              </div>
              <h3 className="cart-empty-title">Your shopping bag is empty</h3>
              <p className="cart-empty-text">
                Explore our ultra-filtered proteins and performance formulas to fuel your training regimen.
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onClose();
                  onExploreShop();
                }}
              >
                START SHOPPING
              </button>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {cartItems.length > 0 && (
          <div className="drawer-footer">
            <div className="cart-summary-row">
              <span className="summary-label">Subtotal</span>
              <span className="summary-amount">₹{subtotal.toLocaleString()}</span>
            </div>
            <div className="cart-summary-row">
              <span className="summary-label">Estimated Shipping</span>
              <span className="summary-amount">
                {subtotal >= freeShippingThreshold ? 'FREE' : '₹99'}
              </span>
            </div>

            <div className="cart-total-row">
              <span className="total-label">Total</span>
              <span className="total-amount">
                ₹{(subtotal + (subtotal >= freeShippingThreshold ? 0 : 99)).toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              className="btn-primary drawer-checkout-btn"
              onClick={onCheckout}
            >
              PROCEED TO CHECKOUT
            </button>

            <p className="cart-security-note">
              ✓ Cash on Delivery (COD) available • Complimentary delivery over ₹1,999
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
