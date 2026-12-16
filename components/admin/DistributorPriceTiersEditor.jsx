"use client";

import Input from "@/components/common/Input";
import Button from "@/components/common/Button";

function emptyTier() {
  return { minQty: "", maxQty: "", price: "" };
}

export default function DistributorPriceTiersEditor({ value = [], onChange, error }) {
  const tiers = Array.isArray(value) && value.length ? value : [emptyTier()];

  const setTier = (index, key, val) => {
    const next = tiers.map((tier, i) => (i === index ? { ...tier, [key]: val } : tier));
    onChange(next);
  };

  const addTier = () => onChange([...tiers, emptyTier()]);

  const removeTier = (index) => {
    onChange(tiers.length === 1 ? [emptyTier()] : tiers.filter((_, i) => i !== index));
  };

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-medium text-ink-900">Distributor volume pricing</p>
        <p className="text-xs text-slate-500 mt-0.5">
          Optional wholesale tiers by order quantity. Shown on the product page only to approved distributors.
          Retail customers always see the standard variation price.
        </p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex flex-col gap-3">
        {tiers.map((tier, index) => (
          <div key={`tier-${index}`} className="admin-variant">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <Input
                  label="From (qty)"
                  type="number"
                  min="1"
                  step="1"
                  value={tier.minQty}
                  onChange={(e) => setTier(index, "minQty", e.target.value)}
                  placeholder="1"
                />
              </div>
              <div className="sm:col-span-3">
                <Input
                  label="To (qty)"
                  type="number"
                  min="1"
                  step="1"
                  value={tier.maxQty}
                  onChange={(e) => setTier(index, "maxQty", e.target.value)}
                  placeholder="Blank = no max"
                />
              </div>
              <div className="sm:col-span-4">
                <Input
                  label="Price per unit (Rs.)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={tier.price}
                  onChange={(e) => setTier(index, "price", e.target.value)}
                  required={Boolean(tier.minQty || tier.maxQty)}
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={() => removeTier(index)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <Button type="button" variant="secondary" onClick={addTier}>
        + Add tier
      </Button>
    </div>
  );
}