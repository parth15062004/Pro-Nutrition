import React from 'react';

export default function PromoBanner({ onShopPerformance }) {
  return (
    <section className="promo-banner-section">
      <div className="container">
        <div className="promo-banner-card">
          <div className="promo-banner-content">
            <span className="promo-kicker">ATHLETIC ELEVATION</span>
            <h2 className="promo-title">YOUR TRAINING DESERVES BETTER.</h2>
            <p className="promo-subtitle">Build your stack. Train with purpose.</p>
          </div>

          <div className="promo-banner-action">
            <button 
              type="button" 
              className="btn-primary promo-btn"
              onClick={onShopPerformance}
            >
              SHOP PERFORMANCE
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
