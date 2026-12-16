"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useCustomerSession } from "@/components/account/useCustomerSession";
import {
  cartLineSubtotal,
  cartLineUnitPrice,
  cheapestInStockVariant,
  normalizeDistributorPriceTiers,
} from "@/lib/product";

const CartContext = createContext(null);
const STORAGE_KEY = "agmoo_cart_v1";

function cartKey(item) {
  return item.variantId;
}

function normalizeStoredItem(item) {
  if (!item || typeof item !== "object") return null;
  const retailPrice = Number(item.retailPrice ?? item.price);
  if (!item.variantId || !item.productId) return null;
  return {
    ...item,
    retailPrice,
    price: retailPrice,
    distributorPriceTiers:
      item.distributorPriceTiers == null
        ? null
        : normalizeDistributorPriceTiers(item.distributorPriceTiers),
  };
}

export function CartProvider({ children }) {
  const { customer } = useCustomerSession();
  const useDistributorPricing = customer?.role === "DISTRIBUTOR";

  const [items, setItems] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const tierFetchAttemptedRef = useRef(new Set());

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const normalized = Array.isArray(parsed)
          ? parsed.map(normalizeStoredItem).filter(Boolean)
          : [];
        setItems(normalized);
      }
    } catch {
      // ignore corrupted local storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated || !useDistributorPricing) return;
    const missingIds = [
      ...new Set(
        items
          .filter((item) => item.distributorPriceTiers == null)
          .map((item) => item.productId)
          .filter((id) => !tierFetchAttemptedRef.current.has(id))
      ),
    ];
    if (!missingIds.length) return;

    missingIds.forEach((id) => tierFetchAttemptedRef.current.add(id));

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/products/distributor-tiers?ids=${missingIds.join(",")}`);
        const map = res.ok ? (await res.json()).tiersByProductId || {} : {};
        if (cancelled) return;
        setItems((prev) =>
          prev.map((item) => {
            if (item.distributorPriceTiers != null) return item;
            if (!missingIds.includes(item.productId)) return item;
            const tiers = normalizeDistributorPriceTiers(map[item.productId]);
            return { ...item, distributorPriceTiers: tiers };
          })
        );
      } catch {
        // ignore
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated, items, useDistributorPricing]);

  const addItem = (product, quantity = 1, variant) => {
    const selected = variant || cheapestInStockVariant(product);
    if (!selected?.id) return;
    const tiers = normalizeDistributorPriceTiers(product.distributorPriceTiers);
    const retailPrice = Number(selected.price);

    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === selected.id);
      const maxQty = Number(selected.stock);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, maxQty);
        return prev.map((i) =>
          i.variantId === selected.id
            ? {
                ...i,
                quantity: nextQty,
                stock: maxQty,
                retailPrice,
                price: retailPrice,
                distributorPriceTiers: tiers.length ? tiers : i.distributorPriceTiers,
              }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: selected.id,
          name: product.name,
          variantName: selected.name,
          slug: product.slug,
          retailPrice,
          price: retailPrice,
          distributorPriceTiers: tiers.length ? tiers : null,
          image: Array.isArray(product.images) ? product.images[0] : null,
          stock: maxQty,
          quantity: Math.min(quantity, maxQty),
        },
      ];
    });
  };

  const updateQuantity = (variantId, quantity) => {
    setItems((prev) =>
      prev.map((i) =>
        cartKey(i) === variantId
          ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock)) }
          : i
      )
    );
  };

  const removeItem = (variantId) => {
    setItems((prev) => prev.filter((i) => cartKey(i) !== variantId));
  };

  const clearCart = () => setItems([]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + cartLineSubtotal(item, useDistributorPricing), 0),
    [items, useDistributorPricing]
  );

  const totalItems = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const getLinePricing = (item) => {
    const unitPrice = cartLineUnitPrice(item, useDistributorPricing);
    return {
      unitPrice,
      lineTotal: unitPrice * item.quantity,
      retailUnitPrice: Number(item.retailPrice ?? item.price),
    };
  };

  const value = {
    items,
    hydrated,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    totalItems,
    useDistributorPricing,
    getLinePricing,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}