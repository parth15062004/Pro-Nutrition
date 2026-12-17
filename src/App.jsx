import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import CategorySection from './components/CategorySection';
import Bestsellers from './components/Bestsellers';
import ProductCatalog from './components/ProductCatalog';
import ProductModal from './components/ProductModal';
import ProteinFinder from './components/ProteinFinder';
import TrustFeatures from './components/TrustFeatures';
import AboutSection from './components/AboutSection';
import PromoBanner from './components/PromoBanner';
import CartDrawer from './components/CartDrawer';
import WishlistDrawer from './components/WishlistDrawer';
import SearchModal from './components/SearchModal';
import Toast from './components/Toast';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import CheckoutModal from './components/CheckoutModal';
import AccountModal from './components/AccountModal';

import { fetchProducts } from './services/productService';
import { CATEGORIES } from './data/products';
import { useAuth } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import { WishlistProvider, useWishlist } from './context/WishlistContext';
import './App.css';

function AppContent({ theme, toggleTheme, showToast }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const {
    cartItems,
    totalQuantity,
    isCartOpen,
    setIsCartOpen,
    handleAddToCart,
    handleUpdateQuantity,
    handleRemoveItem
  } = useCart();

  // Checkout State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] = useState(false);

  // Account Dashboard State
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState('profile');

  const handleOpenAccount = (tab = 'profile') => {
    setAccountTab(tab);
    setIsAccountOpen(true);
  };

  // Products & Category State
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  // Load products from authoritative MongoDB API
  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProducts();
      setProducts(data);
    } catch (err) {
      console.error("Failed to load products from API:", err);
      setError("Unable to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Interactive UI Drawers & Modals
  const [activeModalProduct, setActiveModalProduct] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Wishlist Context Integration
  const {
    wishlistProducts,
    wishlistIds,
    wishlistCount,
    isWishlistOpen,
    setIsWishlistOpen,
    toggleWishlist,
    removeFromWishlist,
    isInWishlist
  } = useWishlist();

  const catalogRef = useRef(null);

  // Move item from wishlist to cart
  const handleMoveToCart = async (product) => {
    await handleAddToCart(product);
    await removeFromWishlist(product.slug || product.id);
  };

  // Quick View Modal Handlers
  const handleOpenQuickView = (product) => {
    setActiveModalProduct(product);
  };

  const handleCloseQuickView = () => {
    setActiveModalProduct(null);
  };

  const handleReviewUpdated = useCallback((updatedSlug, stats) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.slug === updatedSlug
          ? { ...p, rating: stats.averageRating, reviewsCount: stats.totalReviews }
          : p
      )
    );
  }, []);

  // Category Filtering & Smooth Navigation
  const handleSelectCategory = (catId) => {
    setSelectedCategory(catId);
    if (catalogRef.current) {
      catalogRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCheckout = () => {
    setIsCartOpen(false);
    if (!isAuthenticated) {
      setPendingCheckoutAfterAuth(true);
      openAuthModal('login');
      showToast('Please sign in to proceed with Cash on Delivery checkout.', 'info');
    } else {
      setIsCheckoutOpen(true);
    }
  };

  // Re-open checkout automatically after guest signs in or registers
  useEffect(() => {
    if (isAuthenticated && pendingCheckoutAfterAuth) {
      setPendingCheckoutAfterAuth(false);
      setIsCheckoutOpen(true);
    }
  }, [isAuthenticated, pendingCheckoutAfterAuth]);

  // Computed & Filtered Products
  const filteredProducts = useMemo(() => {
    let list = [...products];

    // Category Filter
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    // Search Filter
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.flavor.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    // Sorting Engine
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      // 'featured' -> Bestsellers first
      list.sort((a, b) => (b.bestseller ? 1 : 0) - (a.bestseller ? 1 : 0));
    }

    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="site-wrapper">
      {/* Sticky Clean Navbar */}
      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        cartCount={totalQuantity}
        wishlistCount={wishlistCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenAccount={handleOpenAccount}
        onSelectCategory={handleSelectCategory}
        onScrollToSection={handleScrollToSection}
      />

      {/* Main Experience Flow */}
      <main id="main-content">
        {/* Hero Section */}
        <Hero
          onShopProtein={() => handleSelectCategory('protein')}
          onExplorePerformance={() => handleSelectCategory('performance')}
        />

        {/* Shop By Category */}
        <CategorySection onSelectCategory={handleSelectCategory} />

        {/* Bestsellers Section */}
        <Bestsellers
          products={products}
          loading={loading}
          error={error}
          onQuickView={handleOpenQuickView}
          onAddToCart={handleAddToCart}
          wishlistIds={wishlistIds}
          onToggleWishlist={toggleWishlist}
        />

        {/* Trust & Craft Section */}
        <TrustFeatures />

        {/* Interactive Protein Finder */}
        <ProteinFinder
          products={products}
          loading={loading}
          onQuickView={handleOpenQuickView}
          onAddToCart={handleAddToCart}
        />

        {/* Brand Editorial Philosophy */}
        <AboutSection onExploreShop={() => handleScrollToSection('catalog')} />

        {/* Complete Product Catalog */}
        <ProductCatalog
          catalogRef={catalogRef}
          products={filteredProducts}
          loading={loading}
          error={error}
          onRetry={loadProducts}
          categories={CATEGORIES}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onQuickView={handleOpenQuickView}
          onAddToCart={handleAddToCart}
          wishlistIds={wishlistIds}
          onToggleWishlist={toggleWishlist}
        />

        {/* Promotional Banner */}
        <PromoBanner onShopPerformance={() => handleSelectCategory('performance')} />
      </main>

      {/* Footer */}
      <Footer
        onSelectCategory={handleSelectCategory}
        onScrollToSection={handleScrollToSection}
        onShowToast={showToast}
      />

      {/* Modals & Drawers */}
      <ProductModal
        key={activeModalProduct ? activeModalProduct.id : 'none'}
        product={activeModalProduct}
        onClose={handleCloseQuickView}
        onAddToCart={handleAddToCart}
        isWishlisted={activeModalProduct ? isInWishlist(activeModalProduct) : false}
        onToggleWishlist={toggleWishlist}
        onReviewUpdated={handleReviewUpdated}
        onShowToast={showToast}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={handleCheckout}
        onExploreShop={() => handleScrollToSection('catalog')}
      />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistProducts={wishlistProducts}
        onAddToCart={handleMoveToCart}
        onRemoveWishlist={removeFromWishlist}
        onExploreShop={() => handleScrollToSection('catalog')}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={products}
        onSelectProduct={handleOpenQuickView}
        onViewAllResults={(query) => {
          setSearchQuery(query);
          handleScrollToSection('catalog');
        }}
      />

      {/* Authentication Modal (Login / Register / Forgot / Reset / Profile) */}
      <AuthModal onShowToast={showToast} />

      {/* Cash on Delivery Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOpenAuth={openAuthModal}
        onShowToast={showToast}
      />

      {/* Customer Account Dashboard Modal */}
      <AccountModal
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        initialTab={accountTab}
        onShowToast={showToast}
      />
    </div>
  );
}

export default function App() {
  // Theme State (Persisted in localStorage)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('apro_theme') || 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('apro_theme', theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // Toast Notification State
  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const closeToast = () => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast(null);
  };

  return (
    <CartProvider onShowToast={showToast}>
      <WishlistProvider onShowToast={showToast}>
        <AppContent theme={theme} toggleTheme={toggleTheme} showToast={showToast} />
        {/* Action Notification Toast */}
        <Toast toast={toast} onClose={closeToast} />
      </WishlistProvider>
    </CartProvider>
  );
}
