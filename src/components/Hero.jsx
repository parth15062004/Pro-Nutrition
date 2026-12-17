import React from 'react';

export default function Hero({ onShopProtein, onExplorePerformance }) {
  return (
    <section id="hero" className="hero-section hero-cinematic-section">
      {/* Full-Bleed Cinematic Dual-Theme Photographic Background Poster */}
      <div className="hero-poster-backdrop" aria-hidden="true">
        <img
          src="/images/hero/pronutrition-hero-light.webp"
          alt=""
          className="hero-poster-img hero-poster-light"
          loading="eager"
          fetchPriority="high"
        />
        <img
          src="/images/hero/pronutrition-hero-dark.webp"
          alt=""
          className="hero-poster-img hero-poster-dark"
          loading="eager"
          fetchPriority="high"
        />
        {/* Directional scrim for left-column typographic contrast */}
        <div className="hero-poster-overlay" />
      </div>

      <div className="container hero-container">
        {/* Typographic Content Column */}
        <div className="hero-content">
          <div className="hero-kicker">
            <span className="hero-kicker-line" aria-hidden="true"></span>
            <span className="hero-kicker-text">PRO NUTRITION / ATHLETIC PERFORMANCE SERIES</span>
          </div>

          <h1 className="hero-title">
            FUEL YOUR <br />
            <span className="hero-title-accent">POTENTIAL.</span>
          </h1>

          <p className="hero-subtitle">
            Find your training essentials. Explore protein, creatine, and performance nutrition crafted for disciplined athletes.
          </p>

          <div className="hero-cta-group">
            <button 
              type="button" 
              className="btn-primary" 
              onClick={onShopProtein}
            >
              SHOP PROTEIN
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button 
              type="button" 
              className="btn-secondary" 
              onClick={onExplorePerformance}
            >
              EXPLORE PERFORMANCE
            </button>
          </div>

          {/* Minimal Editorial Product-Discovery Line */}
          <div className="hero-discovery-bar">
            <span className="hero-discovery-label">CURATED DISCIPLINES</span>
            <span className="hero-discovery-divider" aria-hidden="true">—</span>
            <span className="hero-discovery-item">PROTEIN</span>
            <span className="hero-discovery-dot" aria-hidden="true">/</span>
            <span className="hero-discovery-item">CREATINE</span>
            <span className="hero-discovery-dot" aria-hidden="true">/</span>
            <span className="hero-discovery-item">PERFORMANCE</span>
          </div>
        </div>

        {/* Visual Stage spacer ensuring right-column balance */}
        <div className="hero-stage-spacer" aria-hidden="true"></div>
      </div>
    </section>
  );
}
