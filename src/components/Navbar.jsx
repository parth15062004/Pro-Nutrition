import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ 
  theme = 'light',
  onToggleTheme,
  cartCount = 0, 
  wishlistCount = 0, 
  onOpenCart, 
  onOpenWishlist, 
  onOpenSearch, 
  onSelectCategory, 
  onScrollToSection,
  onOpenAccount
}) {
  const { user, isAuthenticated, openAuthModal, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (sectionId, categoryFilter = null) => {
    setMobileMenuOpen(false);
    if (categoryFilter && onSelectCategory) {
      onSelectCategory(categoryFilter);
    }
    if (onScrollToSection) {
      onScrollToSection(sectionId);
    }
  };

  return (
    <>
      <header className={`navbar-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="navbar-container">
          {/* Mobile Hamburger Button */}
          <button 
            type="button" 
            className="navbar-mobile-toggle" 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
              {mobileMenuOpen ? (
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <path d="M3 7h18M3 12h18M3 17h18" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </svg>
          </button>

          {/* Left: Brand Identity */}
          <div className="navbar-brand">
            <a href="#hero" onClick={(e) => { e.preventDefault(); handleNavClick('hero'); }} aria-label="Pro Nutrition Home">
              <img
                src="/branding/pronutrition-logo-light.svg"
                alt="Pro Nutrition"
                className="brand-logo-img logo-light-only"
                width="200"
                height="32"
              />
              <img
                src="/branding/pronutrition-logo-dark.svg"
                alt="Pro Nutrition"
                className="brand-logo-img logo-dark-only"
                width="200"
                height="32"
              />
            </a>
          </div>

          {/* Center: Clean Editorial Navigation */}
          <nav className="navbar-links" aria-label="Main Navigation">
            <button 
              type="button" 
              className="nav-link" 
              onClick={() => handleNavClick('catalog', 'all')}
            >
              SHOP
            </button>
            <button 
              type="button" 
              className="nav-link" 
              onClick={() => handleNavClick('catalog', 'protein')}
            >
              PROTEIN
            </button>
            <button 
              type="button" 
              className="nav-link" 
              onClick={() => handleNavClick('catalog', 'performance')}
            >
              PERFORMANCE
            </button>
            <button 
              type="button" 
              className="nav-link" 
              onClick={() => handleNavClick('catalog', 'vitamins')}
            >
              VITAMINS
            </button>
            <button 
              type="button" 
              className="nav-link" 
              onClick={() => handleNavClick('about')}
            >
              ABOUT
            </button>
          </nav>

          {/* Right: Actions */}
          <div className="navbar-actions">
            {/* Light / Dark Mode Toggle */}
            <button 
              type="button" 
              className="navbar-action-btn theme-toggle-btn" 
              onClick={onToggleTheme} 
              aria-label={theme === 'light' ? "Switch to dark mode" : "Switch to light mode"}
              title={theme === 'light' ? "Dark mode" : "Light mode"}
            >
              {theme === 'light' ? (
                /* Minimalist Moon */
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                /* Minimalist Sun */
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              )}
            </button>

            {/* Search Icon */}
            <button 
              type="button" 
              className="navbar-action-btn" 
              onClick={onOpenSearch} 
              aria-label="Search products"
              title="Search"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
            </button>

            {/* Wishlist Icon */}
            <button 
              type="button" 
              className="navbar-action-btn" 
              onClick={onOpenWishlist} 
              aria-label="View wishlist"
              title="Wishlist"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill={wishlistCount > 0 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.75">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
              {wishlistCount > 0 && (
                <span className="navbar-badge" aria-label={`${wishlistCount} items in wishlist`}>
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Account / Auth Trigger */}
            {isAuthenticated && user ? (
              <button
                type="button"
                className="navbar-account-btn"
                onClick={() => (onOpenAccount ? onOpenAccount('profile') : openAuthModal('profile'))}
                aria-label="View athlete profile and account dashboard"
                title={`Signed in as ${user.name}`}
              >
                <span className="navbar-account-avatar">{user.name.charAt(0).toUpperCase()}</span>
                <span className="navbar-account-name">{user.name.split(' ')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                className="navbar-action-btn"
                onClick={() => openAuthModal('login')}
                aria-label="Athlete sign in or register"
                title="Sign In / Register"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </button>
            )}

            {/* Cart Icon */}
            <button 
              type="button" 
              className="navbar-action-btn navbar-cart-btn" 
              onClick={onOpenCart} 
              aria-label="View shopping bag"
              title="Shopping Bag"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
              {cartCount > 0 && (
                <span className="navbar-badge" aria-label={`${cartCount} items in cart`}>
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="mobile-nav-backdrop" onClick={() => setMobileMenuOpen(false)}>
          <div className="mobile-nav-panel" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-nav-header">
              <div className="mobile-brand-logo">
                <img
                  src="/branding/pronutrition-logo-light.svg"
                  alt="Pro Nutrition"
                  className="brand-logo-img logo-light-only"
                  width="170"
                  height="28"
                />
                <img
                  src="/branding/pronutrition-logo-dark.svg"
                  alt="Pro Nutrition"
                  className="brand-logo-img logo-dark-only"
                  width="170"
                  height="28"
                />
              </div>
              <div className="mobile-header-actions">
                <button 
                  type="button" 
                  className="mobile-theme-toggle" 
                  onClick={onToggleTheme}
                  aria-label={theme === 'light' ? "Switch to dark mode" : "Switch to light mode"}
                >
                  {theme === 'light' ? '☾ DARK' : '☼ LIGHT'}
                </button>
                <button 
                  type="button" 
                  className="mobile-close-btn"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
            <nav className="mobile-nav-links">
              <button 
                type="button" 
                className="mobile-nav-link" 
                onClick={() => handleNavClick('catalog', 'all')}
              >
                <span>SHOP ALL</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
              </button>
              <button 
                type="button" 
                className="mobile-nav-link" 
                onClick={() => handleNavClick('catalog', 'protein')}
              >
                <span>PROTEIN</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
              </button>
              <button 
                type="button" 
                className="mobile-nav-link" 
                onClick={() => handleNavClick('catalog', 'performance')}
              >
                <span>PERFORMANCE</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
              </button>
              <button 
                type="button" 
                className="mobile-nav-link" 
                onClick={() => handleNavClick('catalog', 'vitamins')}
              >
                <span>VITAMINS</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
              </button>
              <button 
                type="button" 
                className="mobile-nav-link" 
                onClick={() => handleNavClick('about')}
              >
                <span>ABOUT</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
              </button>
              <button 
                type="button" 
                className="mobile-nav-link" 
                onClick={() => handleNavClick('finder')}
              >
                <span>PROTEIN FINDER</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
              </button>

              {/* Mobile Auth Actions */}
              {isAuthenticated && user ? (
                <>
                  <button 
                    type="button" 
                    className="mobile-nav-link" 
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (onOpenAccount) onOpenAccount('profile');
                      else openAuthModal('profile');
                    }}
                  >
                    <span>MY ACCOUNT ({user.name.split(' ')[0]})</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                  <button 
                    type="button" 
                    className="mobile-nav-link" 
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                    }}
                    style={{ color: '#8F2D36' }}
                  >
                    <span>LOG OUT</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                </>
              ) : (
                <button 
                  type="button" 
                  className="mobile-nav-link" 
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('login');
                  }}
                >
                  <span>SIGN IN / REGISTER</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                </button>
              )}
            </nav>
            <div className="mobile-nav-footer">
              <p className="mobile-nav-tagline">"Fuel Your Potential."</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
