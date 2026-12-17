import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "./AuthContext.jsx";
import * as cartService from "../services/cartService.js";
import { fetchProducts } from "../services/productService.js";

const CartContext = createContext(null);

/**
 * Normalizes a server cart line item to what the existing UI expects:
 * flattens product fields (id, name, visual) while retaining variantSku and totals.
 */
function normalizeServerItem(serverItem) {
  const prod = serverItem.product || {};
  return {
    id: prod.slug || prod.id,
    slug: prod.slug || prod.id,
    name: prod.name || "Product",
    flavor: serverItem.flavor,
    variantSku: serverItem.variantSku,
    size: serverItem.size || "Standard",
    price: serverItem.price,
    oldPrice: serverItem.oldPrice,
    quantity: serverItem.quantity,
    stock: serverItem.stock,
    inStock: serverItem.inStock !== false,
    lineTotal: serverItem.lineTotal,
    visual: prod.visual,
    product: prod
  };
}

export function CartProvider({ children, onShowToast }) {
  const { user, isAuthenticated } = useAuth();

  const [cartItems, setCartItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [totalQuantity, setTotalQuantity] = useState(0);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Cached catalog for hydrating guest items
  const catalogCacheRef = useRef([]);
  // Track previous auth status to detect transitions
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
      console.warn("Could not fetch catalog for cart hydration:", err.message);
      return [];
    }
  }, []);

  /**
   * Loads and displays the guest cart from localStorage
   */
  const loadAndDisplayGuestCart = useCallback(async () => {
    setCartLoading(true);
    setCartError(null);
    try {
      const guestRaw = cartService.loadGuestCart();
      if (guestRaw.length === 0) {
        setCartItems([]);
        setSubtotal(0);
        setTotalQuantity(0);
        return;
      }
      const catalog = await ensureCatalog();
      const hydrated = cartService.hydrateGuestCart(guestRaw, catalog);
      setCartItems(hydrated.items);
      setSubtotal(hydrated.subtotal);
      setTotalQuantity(hydrated.totalQuantity);
    } catch (err) {
      console.error("Failed to load guest cart:", err);
      setCartItems([]);
      setSubtotal(0);
      setTotalQuantity(0);
    } finally {
      setCartLoading(false);
    }
  }, [ensureCatalog]);

  /**
   * Loads the authenticated user's cart from the backend
   */
  const loadAndDisplayUserCart = useCallback(async () => {
    setCartLoading(true);
    setCartError(null);
    try {
      const res = await cartService.fetchCart();
      if (res && res.cart) {
        const items = (res.cart.items || []).map(normalizeServerItem);
        setCartItems(items);
        setSubtotal(res.cart.subtotal || 0);
        setTotalQuantity(res.cart.totalQuantity || 0);
      }
    } catch (err) {
      console.error("Failed to load authenticated cart:", err);
      if (err.status === 401) {
        // Session expired; fall back to clean guest state
        setCartItems([]);
        setSubtotal(0);
        setTotalQuantity(0);
        if (onShowToast) {
          onShowToast("Session expired. Please sign in again.", "warning");
        }
      } else {
        setCartError(err.message || "Failed to load cart");
      }
    } finally {
      setCartLoading(false);
    }
  }, [onShowToast]);

  /**
   * Handles authentication transitions:
   * 1. Guest -> Authenticated (Login/Register): Merges guest items into server cart
   * 2. Authenticated -> Guest (Logout): Clears server cart, resets state
   * 3. Initial mount: loads appropriate cart
   */
  useEffect(() => {
    const handleAuthChange = async () => {
      const wasAuth = prevAuthRef.current;
      const isAuth = isAuthenticated;
      prevAuthRef.current = isAuth;

      if (!wasAuth && isAuth) {
        // Transition: Guest logged in
        setCartLoading(true);
        const { items: guestItems, mergeId } = cartService.getOrCreatePendingMerge();
        if (guestItems.length > 0) {
          try {
            // Attempt atomic, idempotent server merge with stable mergeId
            const mergePayload = guestItems.map((g) => ({
              productSlug: g.productSlug,
              variantSku: g.variantSku,
              quantity: g.quantity
            }));
            const mergeRes = await cartService.mergeCart(mergePayload, mergeId);
            // Merge succeeded: now safe to clear guest storage
            cartService.clearGuestCart();

            if (mergeRes && mergeRes.cart) {
              const items = (mergeRes.cart.items || []).map(normalizeServerItem);
              setCartItems(items);
              setSubtotal(mergeRes.cart.subtotal || 0);
              setTotalQuantity(mergeRes.cart.totalQuantity || 0);
            }
            if (onShowToast) {
              onShowToast("Your guest bag was merged into your account", "success");
            }
          } catch (mergeErr) {
            console.warn("Guest cart merge failed; retaining local items:", mergeErr.message);
            // Fall back to loading server cart; guest items preserved in localStorage for retry
            await loadAndDisplayUserCart();
          } finally {
            setCartLoading(false);
          }
        } else {
          // No guest items; directly load user's existing server cart
          await loadAndDisplayUserCart();
        }
      } else if (wasAuth && !isAuth) {
        // Transition: User logged out
        // Clear server cart from memory to prevent data leakage
        setCartItems([]);
        setSubtotal(0);
        setTotalQuantity(0);
        cartService.clearGuestCart();
        await loadAndDisplayGuestCart();
      } else {
        // Initial mount
        if (isAuth) {
          loadAndDisplayUserCart();
        } else {
          loadAndDisplayGuestCart();
        }
      }
    };

    handleAuthChange();
  }, [isAuthenticated, loadAndDisplayUserCart, loadAndDisplayGuestCart, onShowToast]);

  /**
   * Resolves a variant SKU given a product and desired flavor.
   */
  const resolveVariantSku = useCallback(
    async (product, desiredFlavor) => {
      let variants = product.variants;
      if (!variants || variants.length === 0) {
        const catalog = await ensureCatalog();
        const found = catalog.find((p) => (p.slug || p.id) === (product.slug || product.id));
        variants = found?.variants || [];
      }

      if (variants && variants.length > 0) {
        const match =
          variants.find((v) => v.flavor.toLowerCase() === (desiredFlavor || "").toLowerCase()) ||
          variants[0];
        return match.sku;
      }

      return product.sku || `${product.slug || product.id}-STD`;
    },
    [ensureCatalog]
  );

  /**
   * Add Item to Cart (Handles both Authenticated & Guest flows)
   */
  const handleAddToCart = useCallback(
    async (product, quantity = 1) => {
      if (!product) return;
      const parsedQty = Math.max(1, Number(quantity) || 1);
      const productSlug = product.slug || product.id;
      const desiredFlavor = product.flavor || product.availableFlavors?.[0] || "Original";
      const variantSku = await resolveVariantSku(product, desiredFlavor);

      if (isAuthenticated) {
        try {
          const res = await cartService.addToCart(productSlug, variantSku, parsedQty);
          if (res && res.cart) {
            const items = (res.cart.items || []).map(normalizeServerItem);
            setCartItems(items);
            setSubtotal(res.cart.subtotal || 0);
            setTotalQuantity(res.cart.totalQuantity || 0);
          }
          if (onShowToast) {
            onShowToast(`Added ${product.name} (${desiredFlavor}) to cart`, "success");
          }
        } catch (err) {
          console.error("Failed to add item to authenticated cart:", err);
          if (err.status === 401) {
            // Expired session: fall back to guest
            if (onShowToast) onShowToast("Session expired. Please sign in again.", "warning");
          } else {
            if (onShowToast) onShowToast(err.message || "Failed to add item", "error");
          }
        }
      } else {
        // Guest Cart Flow
        const guestRaw = cartService.loadGuestCart();
        const existingIndex = guestRaw.findIndex(
          (i) => i.productSlug === productSlug && i.variantSku === variantSku
        );

        if (existingIndex > -1) {
          guestRaw[existingIndex].quantity += parsedQty;
        } else {
          guestRaw.push({
            productSlug,
            variantSku,
            flavor: desiredFlavor,
            quantity: parsedQty
          });
        }

        cartService.saveGuestCart(guestRaw);
        const catalog = await ensureCatalog();
        const hydrated = cartService.hydrateGuestCart(guestRaw, catalog);
        setCartItems(hydrated.items);
        setSubtotal(hydrated.subtotal);
        setTotalQuantity(hydrated.totalQuantity);

        if (onShowToast) {
          onShowToast(`Added ${product.name} (${desiredFlavor}) to cart`, "success");
        }
      }
    },
    [isAuthenticated, resolveVariantSku, ensureCatalog, onShowToast]
  );

  /**
   * Update Quantity (Handles both Authenticated & Guest flows)
   */
  const handleUpdateQuantity = useCallback(
    async (id, flavor, newQuantity) => {
      if (newQuantity <= 0) {
        await handleRemoveItem(id, flavor);
        return;
      }

      // Find item in current cart state
      const targetItem = cartItems.find(
        (i) => (i.id === id || i.slug === id) && i.flavor.toLowerCase() === flavor.toLowerCase()
      );

      if (!targetItem) return;

      const productSlug = targetItem.slug || targetItem.id;
      const variantSku = targetItem.variantSku;

      if (isAuthenticated) {
        try {
          const res = await cartService.updateCartItemQuantity(productSlug, variantSku, newQuantity);
          if (res && res.cart) {
            const items = (res.cart.items || []).map(normalizeServerItem);
            setCartItems(items);
            setSubtotal(res.cart.subtotal || 0);
            setTotalQuantity(res.cart.totalQuantity || 0);
          }
        } catch (err) {
          console.error("Failed to update cart quantity:", err);
          if (onShowToast) onShowToast(err.message || "Could not update quantity", "error");
        }
      } else {
        // Guest flow
        const guestRaw = cartService.loadGuestCart();
        const matchIdx = guestRaw.findIndex(
          (i) => i.productSlug === productSlug && i.variantSku === variantSku
        );

        if (matchIdx > -1) {
          guestRaw[matchIdx].quantity = newQuantity;
          cartService.saveGuestCart(guestRaw);
          const catalog = await ensureCatalog();
          const hydrated = cartService.hydrateGuestCart(guestRaw, catalog);
          setCartItems(hydrated.items);
          setSubtotal(hydrated.subtotal);
          setTotalQuantity(hydrated.totalQuantity);
        }
      }
    },
    [cartItems, isAuthenticated, ensureCatalog, onShowToast]
  );

  /**
   * Remove Item (Handles both Authenticated & Guest flows)
   */
  const handleRemoveItem = useCallback(
    async (id, flavor) => {
      const targetItem = cartItems.find(
        (i) => (i.id === id || i.slug === id) && i.flavor.toLowerCase() === flavor.toLowerCase()
      );

      if (!targetItem) return;

      const productSlug = targetItem.slug || targetItem.id;
      const variantSku = targetItem.variantSku;

      if (isAuthenticated) {
        try {
          const res = await cartService.removeCartItem(productSlug, variantSku);
          if (res && res.cart) {
            const items = (res.cart.items || []).map(normalizeServerItem);
            setCartItems(items);
            setSubtotal(res.cart.subtotal || 0);
            setTotalQuantity(res.cart.totalQuantity || 0);
          }
          if (onShowToast) onShowToast("Item removed from cart", "info");
        } catch (err) {
          console.error("Failed to remove item from cart:", err);
          if (onShowToast) onShowToast(err.message || "Could not remove item", "error");
        }
      } else {
        // Guest flow
        const guestRaw = cartService.loadGuestCart();
        const filtered = guestRaw.filter(
          (i) => !(i.productSlug === productSlug && i.variantSku === variantSku)
        );
        cartService.saveGuestCart(filtered);
        const catalog = await ensureCatalog();
        const hydrated = cartService.hydrateGuestCart(filtered, catalog);
        setCartItems(hydrated.items);
        setSubtotal(hydrated.subtotal);
        setTotalQuantity(hydrated.totalQuantity);
        if (onShowToast) onShowToast("Item removed from cart", "info");
      }
    },
    [cartItems, isAuthenticated, ensureCatalog, onShowToast]
  );

  /**
   * Clear Cart (Handles both Authenticated & Guest flows)
   */
  const handleClearCart = useCallback(async () => {
    if (isAuthenticated) {
      try {
        const res = await cartService.clearCart();
        if (res && res.cart) {
          setCartItems([]);
          setSubtotal(0);
          setTotalQuantity(0);
        }
        if (onShowToast) onShowToast("Shopping cart cleared", "info");
      } catch (err) {
        console.error("Failed to clear cart:", err);
        if (onShowToast) onShowToast(err.message || "Could not clear cart", "error");
      }
    } else {
      cartService.clearGuestCart();
      setCartItems([]);
      setSubtotal(0);
      setTotalQuantity(0);
      if (onShowToast) onShowToast("Shopping cart cleared", "info");
    }
  }, [isAuthenticated, onShowToast]);

  const value = {
    cartItems,
    subtotal,
    totalQuantity,
    cartLoading,
    cartError,
    isCartOpen,
    setIsCartOpen,
    openCart: () => setIsCartOpen(true),
    closeCart: () => setIsCartOpen(false),
    handleAddToCart,
    handleUpdateQuantity,
    handleRemoveItem,
    handleClearCart,
    refreshCart: isAuthenticated ? loadAndDisplayUserCart : loadAndDisplayGuestCart
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
