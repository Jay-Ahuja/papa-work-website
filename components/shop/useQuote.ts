"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/products";

export interface QuoteItem {
  sku: string;
  description: string;
  qty: number;
  unit: string;
  unit_price: number;
}

const QUOTE_KEY = "nyl_quote";
const UTM_KEY = "nyl_utm";

/** Quote cart, kept in sessionStorage so it survives full page loads. */
export function useQuote() {
  const [items, setItems] = useState<QuoteItem[]>([]);
  const restored = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(QUOTE_KEY) || "[]");
      if (Array.isArray(saved) && saved.length) {
        setItems(saved.filter((i) => i && typeof i.sku === "string" && i.qty > 0).slice(0, 200));
      }
    } catch {}
    restored.current = true;
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    try {
      sessionStorage.setItem(QUOTE_KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const utm = ["utm_source", "utm_medium", "utm_campaign"]
      .filter((key) => params.get(key))
      .map((key) => `${key.slice(4)}=${params.get(key)}`)
      .join(";");
    try {
      if (utm) sessionStorage.setItem(UTM_KEY, utm.slice(0, 120));
    } catch {}
  }, []);

  const add = useCallback((p: Product) => {
    setItems((prev) =>
      prev.some((i) => i.sku === p.sku)
        ? prev.map((i) => (i.sku === p.sku ? { ...i, qty: i.qty + 1 } : i))
        : [...prev, { sku: p.sku, description: p.description, qty: 1, unit: p.unit, unit_price: p.retail_price }],
    );
  }, []);

  const changeQty = useCallback((sku: string, delta: number) => {
    setItems((prev) =>
      prev.map((i) => (i.sku === sku ? { ...i, qty: Math.max(0, i.qty + delta) } : i)).filter((i) => i.qty > 0),
    );
  }, []);

  const remove = useCallback((sku: string) => {
    setItems((prev) => prev.filter((i) => i.sku !== sku));
  }, []);

  const clearSaved = useCallback(() => {
    try {
      sessionStorage.removeItem(QUOTE_KEY);
    } catch {}
  }, []);

  const total = items.reduce((sum, i) => sum + i.qty * i.unit_price, 0);

  return { items, total, add, changeQty, remove, clearSaved };
}

export type Quote = ReturnType<typeof useQuote>;

export const savedUtm = () => {
  try {
    return sessionStorage.getItem(UTM_KEY) || "";
  } catch {
    return "";
  }
};

export const formatTotal = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2 });
