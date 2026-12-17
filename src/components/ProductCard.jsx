import React from 'react';
import ProductImage from './ProductImage';

export default function ProductCard({ 
  product, 
  onQuickView, 
  onAddToCart, 
  isWishlisted, 
  onToggleWishlist 
}) {
  const {
    name,
    categoryLabel,
    flavor,
    price,
    oldPrice,
    rating,
    reviewsCount,
    bestseller,
    tagline,
    visual
  } = product;

  const handleCardClick = (e) => {
    // If the click is on the Add to Cart button or Wishlist button, don't trigger quick view
    if (e.target.closest('.card-action-btn') || e.target.closest('.card-wishlist-btn')) {
      return;
    }
    onQuickView(product);
  };

  return (
    <div className="product-card" onClick={handleCardClick}>
      {/* Top Bar: Badges & Wishlist */}
      <div className="product-card-top">
        <div className="product-badge-group">
          {bestseller && (
            <span className="bestseller-pill">BESTSELLER</span>
          )}
          <span className="category-pill">{categoryLabel}</span>
        </div>

        <button
          type="button"
          className={`card-wishlist-btn ${isWishlisted ? 'is-active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product);
          }}
          aria-label={isWishlisted ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
          title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={isWishlisted ? "#8f2d36" : "none"} stroke={isWishlisted ? "#8f2d36" : "currentColor"} strokeWidth="1.75">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </button>
      </div>

      {/* Visual Presentation Area */}
      <div className="product-card-image-wrap">
        <ProductImage product={product} visual={visual} className="card-visual" />
        
        {/* Hover Quick View Trigger */}
        <button 
          type="button" 
          className="card-quickview-overlay-btn"
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
        >
          QUICK VIEW
        </button>
      </div>

      {/* Product Information */}
      <div className="product-card-content">
        <div className="product-card-meta">
          <span className="product-card-flavor">{flavor}</span>
          <div className="product-card-rating">
            <svg width="13" height="13" viewBox="0 0 24 24" fill={reviewsCount > 0 ? "#b89349" : "#9ca3af"} stroke="none">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            {reviewsCount > 0 ? (
              <>
                <span className="rating-score">{Number(rating).toFixed(1)}</span>
                <span className="rating-count">({reviewsCount})</span>
              </>
            ) : (
              <span className="rating-empty">No reviews</span>
            )}
          </div>
        </div>

        <h3 className="product-card-title">{name}</h3>
        <p className="product-card-tagline">{tagline}</p>

        {/* Pricing & Add to Cart */}
        <div className="product-card-footer">
          <div className="product-card-prices">
            <span className="product-price">₹{price.toLocaleString()}</span>
            {oldPrice && (
              <span className="product-old-price">₹{oldPrice.toLocaleString()}</span>
            )}
          </div>

          <button
            type="button"
            className="btn-primary card-action-btn"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
          >
            ADD TO CART
          </button>
        </div>
      </div>
    </div>
  );
}
