"use client";

import { useEffect, useState } from "react";

export default function QuantitySelector({
  quantity,
  onChange,
  max = 99,
  min = 1,
  size = "md",
  editable = false,
}) {
  const dec = () => onChange(Math.max(min, quantity - 1));
  const inc = () => onChange(Math.min(max, quantity + 1));
  const btnSize = size === "sm" ? "h-8 w-8 text-sm" : "h-10 w-10";
  const inputClass =
    size === "sm"
      ? "w-12 h-8 text-sm"
      : "w-14 h-10 text-sm";

  const [draft, setDraft] = useState(String(quantity));

  useEffect(() => {
    setDraft(String(quantity));
  }, [quantity]);

  const commitDraft = (raw) => {
    const trimmed = String(raw).trim();
    if (!trimmed) {
      setDraft(String(quantity));
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isNaN(parsed)) {
      setDraft(String(quantity));
      return;
    }
    onChange(Math.max(min, Math.min(max, parsed)));
  };

  return (
    <div className="inline-flex items-center rounded-full border border-stone-300 overflow-hidden">
      <button
        type="button"
        onClick={dec}
        disabled={quantity <= min}
        className={`flex items-center justify-center ${btnSize} text-stone-600 hover:bg-brand-50 disabled:opacity-40 disabled:hover:bg-transparent`}
        aria-label="Decrease quantity"
      >
        −
      </button>
      {editable ? (
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commitDraft(draft)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitDraft(draft);
            }
          }}
          className={`${inputClass} border-0 bg-transparent text-center font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:ring-inset [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
          aria-label="Quantity"
        />
      ) : (
        <span className="min-w-[2.5rem] text-center text-sm font-semibold text-stone-800">
          {quantity}
        </span>
      )}
      <button
        type="button"
        onClick={inc}
        disabled={quantity >= max}
        className={`flex items-center justify-center ${btnSize} text-stone-600 hover:bg-brand-50 disabled:opacity-40 disabled:hover:bg-transparent`}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}
