"use client";

import { useEffect, useId, useRef, useState } from "react";
import Input from "@/components/common/Input";

export default function ProductSearchField({ value, productId, onSelect, onCustomChange, error }) {
  const listId = useId();
  const [query, setQuery] = useState(value || "");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    setQuery(value || "");
  }, [value]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!open || query.trim().length < 1) {
      setResults([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/products?search=${encodeURIComponent(query.trim())}&pageSize=12`
        );
        const data = await res.json();
        setResults(data.products || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, open]);

  const pickProduct = (product) => {
    onSelect({ productId: product.id, productName: product.name, isCustomProduct: false });
    setQuery(product.name);
    setOpen(false);
  };

  const useCustom = () => {
    const name = query.trim();
    if (!name) return;
    onCustomChange({ productId: null, productName: name, isCustomProduct: true });
    setOpen(false);
  };

  return (
    <div className="relative">
      <Input
        label="Product"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          onCustomChange({
            productId: null,
            productName: e.target.value,
            isCustomProduct: true,
          });
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        placeholder="Search Agmoo products or type a custom name"
        error={error}
        autoComplete="off"
        list={listId}
        required
      />
      {productId ? (
        <p className="text-xs text-emerald-700 mt-1">Catalog product selected (ID {productId})</p>
      ) : query.trim() ? (
        <p className="text-xs text-slate-500 mt-1">Custom product name will be used on the bill</p>
      ) : null}

      {open && (results.length > 0 || loading || query.trim()) ? (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-stone-200 bg-white shadow-lg max-h-56 overflow-y-auto">
          {loading ? (
            <p className="px-4 py-3 text-sm text-slate-500">Searching…</p>
          ) : null}
          {results.map((product) => (
            <button
              key={product.id}
              type="button"
              className="w-full text-left px-4 py-2.5 text-sm hover:bg-red-50 border-b border-stone-100 last:border-0"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pickProduct(product)}
            >
              {product.name}
            </button>
          ))}
          {query.trim() && !loading ? (
            <button
              type="button"
              className="w-full text-left px-4 py-2.5 text-sm font-medium text-brand-700 hover:bg-red-50"
              onMouseDown={(e) => e.preventDefault()}
              onClick={useCustom}
            >
              Use custom name: &ldquo;{query.trim()}&rdquo;
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}