import { formatCurrency } from "@/lib/utils";
import { formatDistributorTierRange, normalizeDistributorPriceTiers } from "@/lib/product";

export default function DistributorPriceTiersTable({ tiers, highlightQuantity }) {
  const rows = normalizeDistributorPriceTiers(tiers);
  if (!rows.length) return null;

  const qty = Number(highlightQuantity);
  const activeIdx = Number.isInteger(qty) && qty > 0
    ? rows.findIndex((tier) => qty >= tier.minQty && (tier.maxQty == null || qty <= tier.maxQty))
    : -1;

  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
      <p className="text-sm font-semibold text-brand-900 mb-3">Distributor pricing</p>
      <p className="text-xs text-brand-800/80 mb-3">
        Volume tiers for your account. Checkout uses the tier that matches your line quantity.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="text-xs uppercase tracking-wide text-brand-800/70 border-b border-brand-200">
              <th className="py-2 pr-4 font-semibold">Quantity</th>
              <th className="py-2 font-semibold">Unit price</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((tier, index) => {
              const active = index === activeIdx;
              return (
                <tr
                  key={`${tier.minQty}-${tier.maxQty ?? "open"}`}
                  className={active ? "bg-brand-100/80 font-semibold text-brand-900" : "text-stone-700"}
                >
                  <td className="py-2 pr-4">{formatDistributorTierRange(tier)}</td>
                  <td className="py-2">{formatCurrency(tier.price)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}