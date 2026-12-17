import React, { useState, useEffect, useRef, useCallback } from 'react';
import ProductImage from './ProductImage';

export default function SearchModal({
  isOpen,
  onClose,
  products,
  onSelectProduct,
  onViewAllResults
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  const handleDismiss = useCallback(() => {
    setQuery('');
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    document.body.classList.add('modal-open');
    const timer = setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [isOpen, handleDismiss]);

  if (!isOpen) return null;

  const filteredProducts = query.trim()
    ? products.filter((p) => {
        const q = query.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.flavor.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q)
        );
      })
    : [];

  const handleSuggestionClick = (keyword) => {
    setQuery(keyword);
  };

  return (
    <div className="search-modal-backdrop" onClick={handleDismiss} role="dialog" aria-modal="true">
      <div className="search-modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="search-modal-header">
          <div className="search-modal-input-wrap">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to search formulas (e.g., 'protein', 'creatine', 'vanilla')..."
              className="search-modal-input"
              aria-label="Search all products"
            />
            {query && (
              <button
                type="button"
                className="search-modal-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search input"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
          <button
            type="button"
            className="search-modal-close"
            onClick={handleDismiss}
            aria-label="Close search"
          >
            ESC
          </button>
        </div>

        {/* Popular Tags */}
        <div className="search-quick-tags">
          <span className="quick-tags-label">SUGGESTIONS:</span>
          {['Whey Protein', 'Creatine', 'Pre-Workout', 'Mass Gainer', 'Vitamins'].map((tag) => (
            <button
              key={tag}
              type="button"
              className="quick-tag-chip"
              onClick={() => handleSuggestionClick(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Live Search Results */}
        <div className="search-modal-results">
          {query.trim() === '' ? (
            <div className="search-prompt-state">
              <p>Type keywords to discover specific formulations, macros, and flavors.</p>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="search-results-list">
              <div className="search-results-header">
                <span>FOUND {filteredProducts.length} {filteredProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'}</span>
                <button
                  type="button"
                  className="search-view-all-link"
                  onClick={() => {
                    onViewAllResults(query);
                    onClose();
                  }}
                >
                  View in catalog →
                </button>
              </div>
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="search-result-row"
                  onClick={() => {
                    onSelectProduct(p);
                    onClose();
                  }}
                >
                  <div className="search-result-visual">
                    <ProductImage product={p} visual={p.visual} className="search-thumb" />
                  </div>
                  <div className="search-result-info">
                    <div className="search-result-category">{p.categoryLabel} • {p.flavor}</div>
                    <div className="search-result-name">{p.name}</div>
                    <div className="search-result-tagline">{p.tagline}</div>
                  </div>
                  <div className="search-result-price">
                    <span>₹{p.price.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="search-empty-state">
              <p className="empty-search-msg">No products found matching "<strong>{query}</strong>".</p>
              <span className="empty-search-hint">Check for spelling or try searching for "protein" or "creatine".</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
