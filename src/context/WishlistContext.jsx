import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useAuth } from "./AuthContext.jsx";
import * as wishlistService from "../services/wishlistService.js";
import { fetchProducts } from "../services/productService.js";

const WishlistContext = createContext(null);

export function WishlistProvider({ children, onShowToast }) {
  const { isAuthenticated } = useAuth();

  const [wishlistItems, setWishlistItems] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishlistError, setWishlistError] = useState(null);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);

  // Cached catalog for hydrating guest items
  const catalogCacheRef = useRef([]);
  // Track previous auth state to detect transitions
  const prevAuthRef = useRef(isAuthenticated);

  /**
   * Helper to ensure catalog products are loaded for guest hydration
   */
  const ensureCatalog = useCallback(async () => {
    if (catalogCacheRef.current && catalogCacheRef.current.length > 0) {
      return catalogCacheRef.current;
    }
    try {
      const prods = await fetchProducts();
      catalogCacheRef.current = prods;
      return prods;
    } catch (err) {
      console.warn("Could not fetch catalog for wishlist hydration:", err.message);
      return [];
    }
  }, []);

  /**
   * Loads and displays the guest wishlist from localStorage
   */
  const loadAndDisplayGuestWishlist = useCallback(async () => {
    setWishlistLoading(true);
    setWishlistError(null);
    try {
      const guestSlugs = wishlistService.loadGuestWishlist();
      if (guestSlugs.length === 0) {
        setWishlistItems([]);
        return;
      }
      const catalog = await ensureCatalog();
      const hydrated = wishlistService.hydrateGuestWishlist(guestSlugs, catalog);
      setWishlistItems(hydrated);
    } catch (err) {
      console.error("Failed to load guest wishlist:", err);
      setWishlistItems([]);
    } finally {
      setWishlistLoading(false);
    }
  }, [ensureCatalog]);

  /**
   * Loads the authenticated user's wishlist from the backend API
   */
  const loadAndDisplayUserWishlist = useCallback(async () => {
    setWishlistLoading(true);
    setWishlistError(null);
    try {
      const res = await wishlistService.fetchWishlist();
      if (res && res.wishlist) {
        setWishlistItems(res.wishlist.items || []);
      }
    } catch (err) {
      console.error("Failed to load authenticated wishlist:", err);
      if (err.status === 401) {
        setWishlistItems([]);
        if (onShowToast) {
          onShowToast("Session expired. Please sign in again.", "warning");
        }
      } else {
        setWishlistError(err.message || "Failed to load wishlist");
      }
    } finally {
      setWishlistLoading(false);
    }
  }, [onShowToast]);

  /**
   * Handles authentication transitions:
   * 1. Guest -> Authenticated (Login/Register): Merges guest items into server wishlist
   * 2. Authenticated -> Guest (Logout): Clears server wishlist, resets state
   * 3. Initial mount: loads appropriate wishlist
   */
  useEffect(() => {
    const handleAuthChange = async () => {
      const wasAuth = prevAuthRef.current;
      const isAuth = isAuthenticated;
      prevAuthRef.current = isAuth;

      if (!wasAuth && isAuth) {
        // Transition: Guest logged in
        setWishlistLoading(true);
        const guestSlugs = wishlistService.loadGuestWishlist();
        if (guestSlugs.length > 0) {
          try {
            const mergeRes = await wishlistService.mergeWishlist(guestSlugs);
            wishlistService.clearGuestWishlist();

            if (mergeRes && mergeRes.wishlist) {
              setWishlistItems(mergeRes.wishlist.items || []);
            }
            if (onShowToast) {
              onShowToast("Your saved items were added to your account", "success");
            }
          } catch (mergeErr) {
            console.warn("Guest wishlist merge failed; retaining local items:", mergeErr.message);
            await loadAndDisplayUserWishlist();
          } finally {
            setWishlistLoading(false);
          }
        } else {
          await loadAndDisplayUserWishlist();
        }
      } else if (wasAuth && !isAuth) {
        // Transition: User logged out
        setWishlistItems([]);
        wishlistService.clearGuestWishlist();
        await loadAndDisplayGuestWishlist();
      } else {
        // Initial mount
        if (isAuth) {
          loadAndDisplayUserWishlist();
        } else {
          loadAndDisplayGuestWishlist();
        }
      }
    };

    handleAuthChange();
  }, [isAuthenticated, loadAndDisplayUserWishlist, loadAndDisplayGuestWishlist, onShowToast]);

  /**
   * Helper to extract a normalized slug from either a product object or string slug
   */
  const getSlug = (productOrSlug) => {
    if (!productOrSlug) return "";
    if (typeof productOrSlug === "string") return productOrSlug.trim().toLowerCase();
    return (productOrSlug.slug || productOrSlug.id || "").toString().trim().toLowerCase();
  };

  /**
   * Checks whether a given product is currently in the wishlist
   */
  const isInWishlist = useCallback(
    (productOrSlug) => {
      const slug = getSlug(productOrSlug);
      if (!slug) return false;
      return wishlistItems.some((item) => (item.slug || item.id || "").toLowerCase() === slug);
    },
    [wishlistItems]
  );

  /**
   * Adds a product to the wishlist
   */
  const addToWishlist = useCallback(
    async (productOrSlug) => {
      const slug = getSlug(productOrSlug);
      if (!slug) return;

      if (isAuthenticated) {
        try {
          const res = await wishlistService.addToWishlist(slug);
          if (res && res.wishlist) {
            setWishlistItems(res.wishlist.items || []);
          }
          if (onShowToast) {
            const name = typeof productOrSlug === "object" ? productOrSlug.name : "Product";
            onShowToast(`Saved ${name} to wishlist`, "success");
          }
        } catch (err) {
          console.error("Failed to add to server wishlist:", err);
          if (onShowToast) {
            onShowToast(err.message || "Failed to update wishlist", "error");
          }
        }
      } else {
        // Guest mode
        const currentGuestSlugs = wishlistService.loadGuestWishlist();
        if (!currentGuestSlugs.includes(slug)) {
          const updatedSlugs = [...currentGuestSlugs, slug];
          wishlistService.saveGuestWishlist(updatedSlugs);

          // Update in-memory state
          const catalog = await ensureCatalog();
          const hydrated = wishlistService.hydrateGuestWishlist(updatedSlugs, catalog);
          setWishlistItems(hydrated);

          if (onShowToast) {
            const name = typeof productOrSlug === "object" ? productOrSlug.name : "Product";
            onShowToast(`Saved ${name} to wishlist`, "success");
          }
        }
      }
    },
    [isAuthenticated, ensureCatalog, onShowToast]
  );

  /**
   * Removes a product from the wishlist
   */
  const removeFromWishlist = useCallback(
    async (productOrSlug) => {
      const slug = getSlug(productOrSlug);
      if (!slug) return;

      if (isAuthenticated) {
        try {
          const res = await wishlistService.removeFromWishlist(slug);
          if (res && res.wishlist) {
            setWishlistItems(res.wishlist.items || []);
          }
          if (onShowToast) {
            onShowToast("Item removed from wishlist", "info");
          }
        } catch (err) {
          console.error("Failed to remove from server wishlist:", err);
          if (onShowToast) {
            onShowToast(err.message || "Failed to update wishlist", "error");
          }
        }
      } else {
        // Guest mode
        const currentGuestSlugs = wishlistService.loadGuestWishlist();
        const updatedSlugs = currentGuestSlugs.filter((s) => s !== slug);
        wishlistService.saveGuestWishlist(updatedSlugs);

        // Update in-memory state
        const catalog = await ensureCatalog();
        const hydrated = wishlistService.hydrateGuestWishlist(updatedSlugs, catalog);
        setWishlistItems(hydrated);

        if (onShowToast) {
          onShowToast("Item removed from wishlist", "info");
        }
      }
    },
    [isAuthenticated, ensureCatalog, onShowToast]
  );

  /**
   * Toggles a product in or out of the wishlist
   */
  const toggleWishlist = useCallback(
    async (productOrSlug) => {
      if (isInWishlist(productOrSlug)) {
        await removeFromWishlist(productOrSlug);
      } else {
        await addToWishlist(productOrSlug);
      }
    },
    [isInWishlist, addToWishlist, removeFromWishlist]
  );

  // Array of string IDs/slugs for backward compatibility with component props
  const wishlistIds = useMemo(() => {
    return wishlistItems.map((item) => item.slug || item.id);
  }, [wishlistItems]);

  const value = {
    wishlistItems,
    wishlistProducts: wishlistItems,
    wishlistIds,
    wishlistCount: wishlistItems.length,
    wishlistLoading,
    wishlistError,
    isWishlistOpen,
    setIsWishlistOpen,
    toggleWishlistDrawer: () => setIsWishlistOpen((prev) => !prev),
    openWishlistDrawer: () => setIsWishlistOpen(true),
    closeWishlistDrawer: () => setIsWishlistOpen(false),
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist
  };

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
