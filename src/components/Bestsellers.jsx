import React from 'react';
import ProductCard from './ProductCard';

export default function Bestsellers({ 
  products = [], 
  loading = false,
  error = null,
  onQuickView, 
  onAddToCart, 
  wishlistIds, 
  onToggleWishlist 
}) {
  // Filter specifically for the bestseller products
  const bestsellerProducts = products.filter(p => p.bestseller);

  return (
    <section className="bestsellers-section">
      <div className="container">
        <div className="section-header">
          <span className="section-label">FLAGSHIP FORMULAS</span>
          <h2 className="section-title">BESTSELLERS</h2>
          <p className="section-subtitle">
            Performance essentials trusted by athletes and everyday lifters.
          </p>
        </div>

        {loading ? (
          <div className="catalog-status-state">
            <div className="status-spinner" aria-hidden="true"></div>
            <p className="status-text">Loading products...</p>
          </div>
        ) : error ? (
          <div className="catalog-status-state catalog-error-state">
            <p className="status-text error-msg">Unable to load products. Please try again.</p>
          </div>
        ) : bestsellerProducts.length > 0 ? (
          <div className="product-grid">
            {bestsellerProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={onQuickView}
                onAddToCart={onAddToCart}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        ) : (
          <div className="catalog-status-state">
            <p className="status-text">No products available.</p>
          </div>
        )}
      </div>
    </section>
  );
}
