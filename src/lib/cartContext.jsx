import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { getWholesalePrice } from "@/lib/pricing";

const CartContext = createContext(null);
const STORAGE_KEY = "sss_cart_v1";

function lineId(item) {
  return [item.productId, item.brand || "", item.variationKey || ""].join("::");
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore quota errors */
    }
  }, [items]);

  const addBuy = useCallback((item) => {
    setItems((prev) => {
      const id = lineId(item);
      const existing = prev.find((i) => i.id === id && i.type === "buy");
      if (existing) {
        return prev.map((i) =>
          i.id === id && i.type === "buy"
            ? { ...i, quantity: i.quantity + (item.quantity || 1) }
            : i
        );
      }
      return [...prev, { ...item, id, type: "buy" }];
    });
  }, []);

  const addQuote = useCallback((item) => {
    setItems((prev) => {
      const id = lineId(item);
      const existing = prev.find((i) => i.id === id && i.type === "quote");
      if (existing) {
        return prev.map((i) =>
          i.id === id && i.type === "quote"
            ? { ...i, quantity: i.quantity + (item.quantity || 1) }
            : i
        );
      }
      return [...prev, { ...item, id, type: "quote" }];
    });
  }, []);

  const remove = useCallback((id) => setItems((prev) => prev.filter((i) => i.id !== id)), []);

  const updateQty = useCallback((id, qty) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.floor(qty) || 1) } : i))
    );
  }, []);

  const clearType = useCallback(
    (type) => setItems((prev) => prev.filter((i) => i.type !== type)),
    []
  );

  const clearAll = useCallback(() => setItems([]), []);

  const buyItems = useMemo(() => items.filter((i) => i.type === "buy"), [items]);
  const quoteItems = useMemo(() => items.filter((i) => i.type === "quote"), [items]);

  const buySubtotal = useMemo(
    () =>
      buyItems.reduce((sum, i) => {
        const { lineTotal } = getWholesalePrice(i.mrp, i.quantity, i.discount_tiers);
        return sum + (lineTotal || 0);
      }, 0),
    [buyItems]
  );

  const value = {
    items,
    buyItems,
    quoteItems,
    buySubtotal,
    buyCount: buyItems.reduce((n, i) => n + i.quantity, 0),
    quoteCount: quoteItems.reduce((n, i) => n + i.quantity, 0),
    addBuy,
    addQuote,
    remove,
    updateQty,
    clearType,
    clearAll,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}