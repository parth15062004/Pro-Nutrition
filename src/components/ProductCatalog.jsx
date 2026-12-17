import React from 'react';
import ProductCard from './ProductCard';

export default function ProductCatalog({
  products = [],
  loading = false,
  error = null,
  onRetry,
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  onQuickView,
  onAddToCart,
  wishlistIds,
  onToggleWishlist,
  catalogRef
}) {
  return (
    <section id="catalog" ref={catalogRef} className="catalog-section">
      <div className="container">
        {/* Catalog Header */}
        <div className="catalog-header-bar">
          <div>
            <span className="section-label">COMPLETE LINEUP</span>
            <h2 className="section-title">PRODUCT CATALOG</h2>
          </div>

          {/* Live Search Box */}
          <div className="catalog-search-wrapper">
            <div className="search-input-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="search-box-icon">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search by name, flavor or keyword..."
                className="catalog-search-input"
                aria-label="Search products"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search input"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Filter Controls Row: Category Pills + Sort Selector */}
        <div className="catalog-controls-row">
          {/* Category Tabs */}
          <div className="category-pills-scroll" role="tablist" aria-label="Product categories">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.id}
                className={`category-tab-btn ${selectedCategory === cat.id ? 'is-active' : ''}`}
                onClick={() => onSelectCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Sort Selector */}
          <div className="catalog-sort-group">
            <label htmlFor="catalog-sort-select" className="sort-label">Sort by:</label>
            <select
              id="catalog-sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="catalog-sort-select"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* Active Filter Indicators if Search or Category active */}
        {(searchQuery || selectedCategory !== 'all') && (
          <div className="active-filter-strip">
            <span className="results-count-text">
              Showing {products.length} {products.length === 1 ? 'product' : 'products'}
              {searchQuery && <span> matching <strong>"{searchQuery}"</strong></span>}
              {selectedCategory !== 'all' && (
                <span> in <strong>{categories.find(c => c.id === selectedCategory)?.label}</strong></span>
              )}
            </span>
            <button
              type="button"
              className="reset-filters-btn"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('all');
              }}
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Product Cards Grid or Status/Empty States */}
        {loading ? (
          <div className="catalog-status-state">
            <div className="status-spinner" aria-hidden="true"></div>
            <p className="status-text">Loading products...</p>
          </div>
        ) : error ? (
          <div className="catalog-status-state catalog-error-state">
            <p className="status-text error-msg">Unable to load products. Please try again.</p>
            {onRetry && (
              <button type="button" className="btn-secondary" onClick={onRetry}>
                RETRY
              </button>
            )}
          </div>
        ) : products.length > 0 ? (
          <div className="product-grid catalog-grid">
            {products.map((product) => (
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
        ) : searchQuery || selectedCategory !== 'all' ? (
          <div className="catalog-empty-state">
            <div className="empty-state-icon">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
            </div>
            <h3 className="empty-state-title">No products found.</h3>
            <p className="empty-state-text">
              We couldn't find any products matching your search criteria. Try a different query or reset your filters.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('all');
              }}
            >
              SHOW ALL PRODUCTS
            </button>
          </div>
        ) : (
          <div className="catalog-empty-state">
            <h3 className="empty-state-title">No products available.</h3>
          </div>
        )}
      </div>
    </section>
  );
}
