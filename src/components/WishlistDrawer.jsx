import React, { useEffect } from 'react';
import ProductImage from './ProductImage';

export default function WishlistDrawer({
  isOpen,
  onClose,
  wishlistProducts,
  onAddToCart,
  onRemoveWishlist,
  onExploreShop
}) {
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

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="wishlist-drawer-title">
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="drawer-title-group">
            <h2 id="wishlist-drawer-title" className="drawer-title">YOUR WISHLIST</h2>
            <span className="drawer-items-count">({wishlistProducts.length} items)</span>
          </div>

          <button
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            aria-label="Close wishlist drawer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Drawer Body */}
        <div className="drawer-body">
          {wishlistProducts.length > 0 ? (
            <div className="cart-items-list">
              {wishlistProducts.map((product) => (
                <div key={product.id} className="cart-item-card">
                  <div className="cart-item-visual">
                    <ProductImage 
                      product={product}
                      visual={product.visual} 
                      className="cart-item-render"
                    />
                  </div>

                  <div className="cart-item-details">
                    <div className="cart-item-header">
                      <div>
                        <h4 className="cart-item-title">{product.name}</h4>
                        <span className="cart-item-flavor">{product.flavor} • {product.categoryLabel}</span>
                      </div>
                      <button
                        type="button"
                        className="cart-remove-btn"
                        onClick={() => onRemoveWishlist(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        title="Remove"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>

                    <div className="cart-item-pricing-row">
                      <span className="product-price">₹{product.price.toLocaleString()}</span>
                      
                      <button
                        type="button"
                        className="btn-primary card-action-btn"
                        onClick={() => {
                          onAddToCart(product);
                        }}
                      >
                        MOVE TO CART
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="cart-empty-container">
              <div className="cart-empty-icon">
                <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </div>
              <h3 className="cart-empty-title">No saved products</h3>
              <p className="cart-empty-text">
                Tap the heart icon on any formulation to save items you want to stack for future training cycles.
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onClose();
                  onExploreShop();
                }}
              >
                BROWSE PRODUCTS
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
