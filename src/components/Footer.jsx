import React, { useState } from 'react';

export default function Footer({ onSelectCategory, onScrollToSection, onShowToast }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      if (onShowToast) {
        onShowToast('Thank you for subscribing to training dispatches.', 'success');
      }
      setEmail('');
    }
  };

  return (
    <footer className="site-footer">
      <div className="container">
        {/* Top Tier: Brand & Navigation Columns */}
        <div className="footer-top-grid">
          {/* Brand Col */}
          <div className="footer-brand-col">
            <div className="footer-brand-logo">
              <img
                src="/branding/pronutrition-logo-light.svg"
                alt="Pro Nutrition"
                className="brand-logo-img logo-light-only"
                width="190"
                height="30"
              />
              <img
                src="/branding/pronutrition-logo-dark.svg"
                alt="Pro Nutrition"
                className="brand-logo-img logo-dark-only"
                width="190"
                height="30"
              />
            </div>
            <p className="footer-tagline">"Fuel Your Potential."</p>
            <p className="footer-mission">
              Sports nutrition academic demonstration project showcasing a responsive e-commerce experience, 
              custom catalog, and structured product formulation specs.
            </p>

            {/* Newsletter Minimal Form */}
            <form className="footer-newsletter-form" onSubmit={handleSubscribe}>
              <span className="newsletter-label">TRAINING DISPATCHES</span>
              <div className="newsletter-input-wrap">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="newsletter-input"
                  aria-label="Email for newsletter"
                />
                <button type="submit" className="newsletter-btn">
                  JOIN
                </button>
              </div>
              {subscribed && (
                <span className="newsletter-success">✓ You're signed up for private training drops.</span>
              )}
            </form>
          </div> 

          {/* Nav Columns */}
          <div className="footer-nav-col">
            <h4 className="footer-nav-title">SHOP</h4>
            <ul className="footer-links-list">
              <li>
                <button type="button" onClick={() => onSelectCategory('protein')}>Whey Protein</button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('creatine')}>Creatine</button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('performance')}>Pre-Workout</button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('mass-gainer')}>Mass Gainer</button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('plant-protein')}>Plant Protein</button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('vitamins')}>Vitamins</button>
              </li>
            </ul>
          </div>

          <div className="footer-nav-col">
            <h4 className="footer-nav-title">SUPPORT</h4>
            <ul className="footer-links-list">
              <li><a href="#support" onClick={(e) => { e.preventDefault(); onShowToast('Academic Demonstration: Customer care channels are illustrative for this project.', 'info'); }}>Project Inquiries</a></li>
              <li><a href="#shipping" onClick={(e) => { e.preventDefault(); onShowToast('Fulfillment Simulation: Cash on Delivery payment workflow with simulated delivery scheduling.', 'info'); }}>Shipping Details</a></li>
              <li><a href="#returns" onClick={(e) => { e.preventDefault(); onShowToast('Policy Model: Sample return policy guidelines for sealed sports nutrition goods.', 'info'); }}>Returns Policy</a></li>
              <li><a href="#faqs" onClick={(e) => { e.preventDefault(); onShowToast('FAQs: Answers regarding nutrition specifications, allergens, and project architecture.', 'info'); }}>Frequently Asked Questions</a></li>
            </ul>
          </div>

          <div className="footer-nav-col">
            <h4 className="footer-nav-title">COMPANY</h4>
            <ul className="footer-links-list">
              <li>
                <button type="button" onClick={() => onScrollToSection('about')}>About Us</button>
              </li>
              <li>
                <button type="button" onClick={() => onScrollToSection('finder')}>Protein Finder</button>
              </li>
              <li>
                <a href="#discipline" onClick={(e) => { e.preventDefault(); onScrollToSection('hero'); }}>Our Discipline</a>
              </li>
              <li>
                <a href="#collabs" onClick={(e) => { e.preventDefault(); onShowToast('Athlete collaborations opening next quarter.', 'info'); }}>Athlete Roster</a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Tier: Copyright & Disclaimers */}
        <div className="footer-bottom-bar">
          <div className="footer-legal">
            <span>© {new Date().getFullYear()} Pro Nutrition.</span>
          </div>

          {/* Social Icons */}
          <div className="footer-social-links">
            <a href="#instagram" aria-label="Instagram" onClick={(e) => e.preventDefault()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </a>
            <a href="#twitter" aria-label="Twitter / X" onClick={(e) => e.preventDefault()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" />
              </svg>
            </a>
            <a href="#youtube" aria-label="YouTube" onClick={(e) => e.preventDefault()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
