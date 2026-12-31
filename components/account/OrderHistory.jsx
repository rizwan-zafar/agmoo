"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ShareReceiptButton from "@/components/account/ShareReceiptButton";
import Button from "@/components/common/Button";
import EmptyState from "@/components/common/EmptyState";
import Pagination from "@/components/common/Pagination";
import { MAX_RECEIPT_ORDERS, orderReceiptUrl } from "@/lib/orderReceipt";
import { formatCurrency, formatDate, orderStatusColor, publicUploadUrl } from "@/lib/utils";

const STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "DELIVERED"];

const LABELS = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/**
 * The signed-in customer's orders. With `limit` it shows only the latest few and
 * a link to the full list; without it, the list is paginated.
 */
export default function OrderHistory({ limit }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [selecting, setSelecting] = useState(false);
  // Kept across pages, so orders from different pages can be printed together.
  const [selected, setSelected] = useState([]);

  const toggleSelected = (id) =>
    setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const load = useCallback(async () => {
    setFailed(false);
    setData(null);
    try {
      const res = await fetch(`/api/auth/customer/orders?page=${page}&pageSize=${limit || 8}`);
      if (!res.ok) throw new Error();
      setData(await res.json());
    } catch {
      setFailed(true);
    }
  }, [page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  if (failed) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center">
        <p className="text-sm text-red-800">We couldn&apos;t load your orders.</p>
        <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={load}>
          Try again
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <div aria-busy="true" aria-label="Loading orders" className="flex flex-col gap-3">
        {[0, 1].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
        ))}
      </div>
    );
  }

  const { orders, pagination } = data;

  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white">
        <EmptyState
          icon="📦"
          title="No orders yet"
          description="Once you place an order, you can follow it here."
          action={
            <Button as={Link} href="/products">
              Start shopping
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {limit ? null : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-500">
            {selecting ? `Tick the orders you want (up to ${MAX_RECEIPT_ORDERS}).` : "Need several receipts at once?"}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setSelecting((on) => !on);
              setSelected([]);
            }}
          >
            {selecting ? "Cancel" : "Select orders"}
          </Button>
        </div>
      )}

      {orders.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          open={openId === order.id}
          onToggle={() => setOpenId((id) => (id === order.id ? null : order.id))}
          selecting={selecting}
          checked={selected.includes(order.id)}
          disabled={!selected.includes(order.id) && selected.length >= MAX_RECEIPT_ORDERS}
          onSelect={() => toggleSelected(order.id)}
        />
      ))}

      {limit ? (
        pagination.total > orders.length ? (
          <Button as={Link} href="/account/orders" variant="secondary" className="w-full">
            View all {pagination.total} orders
          </Button>
        ) : null
      ) : (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onChange={(next) => {
            setOpenId(null);
            setPage(next);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}

      {selecting ? (
        <div className="sticky bottom-3 z-20 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm">
            <p className="font-semibold text-slate-900" aria-live="polite">
              {selected.length} selected
            </p>
            <button
              type="button"
              className="py-1 font-semibold text-brand-600 hover:underline"
              onClick={() =>
                setSelected((ids) =>
                  [...new Set([...ids, ...orders.map((o) => o.id)])].slice(0, MAX_RECEIPT_ORDERS)
                )
              }
            >
              Select all on this page
            </button>
          </div>
          <ReceiptActions ids={selected} />
        </div>
      ) : null}
    </div>
  );
}

/** Share, download (PDF) and print for the given orders. */
function ReceiptActions({ ids }) {
  const disabled = ids.length === 0;

  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="col-span-2">
        <ShareReceiptButton key={ids.join(",")} ids={ids} />
      </div>
      <Button
        as="a"
        variant="secondary"
        href={disabled ? undefined : orderReceiptUrl(ids)}
        aria-disabled={disabled}
        disabled={disabled}
      >
        Download PDF
      </Button>
      <Button
        as="a"
        variant="secondary"
        href={disabled ? undefined : orderReceiptUrl(ids, "print")}
        target="_blank"
        rel="noopener"
        aria-disabled={disabled}
        disabled={disabled}
      >
        Print
      </Button>
    </div>
  );
}

function OrderCard({ order, open, onToggle, selecting, checked, disabled, onSelect }) {
  // "Shipped" is retired; an older order still marked so is not delivered yet.
  const status = order.status === "SHIPPED" ? "PROCESSING" : order.status;
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const detailsId = `order-${order.id}-details`;

  return (
    <article
      className={`rounded-2xl border bg-white overflow-hidden ${checked ? "border-red-400 ring-1 ring-red-400" : "border-slate-200"}`}
    >
      {selecting ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-slate-100 px-4 py-2 sm:px-5 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            className="h-5 w-5 accent-red-600"
            checked={checked}
            disabled={disabled}
            onChange={onSelect}
          />
          Select {order.orderNumber}
        </label>
      ) : null}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={detailsId}
        className="w-full text-left p-4 sm:p-5 hover:bg-slate-50/70 transition-colors"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-sm sm:text-base break-all">{order.orderNumber}</p>
            <p className="text-xs text-slate-500 mt-0.5">{formatDate(order.createdAt)}</p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${orderStatusColor(status)}`}
          >
            {LABELS[status] || status}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <div className="flex -space-x-2 shrink-0">
            {order.items.slice(0, 3).map((item) => (
              <Thumb key={item.id} item={item} />
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-700 truncate">{order.items.map((i) => i.productName).join(", ")}</p>
            <p className="text-xs text-slate-500">
              {units} {units === 1 ? "item" : "items"}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="font-bold text-slate-900">{formatCurrency(order.totalAmount)}</p>
          <span className="text-sm font-semibold text-brand-600">
            {open ? "Hide details ▲" : "View details ▼"}
          </span>
        </div>
      </button>

      {open ? (
        <div id={detailsId} className="border-t border-slate-100 p-4 sm:p-5 flex flex-col gap-5">
          <Progress status={status} />

          <ReceiptActions ids={[order.id]} />

          <ul className="flex flex-col divide-y divide-slate-100">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <Thumb item={item} />
                <div className="min-w-0 flex-1">
                  {item.product?.status === "ACTIVE" ? (
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="text-sm font-medium text-slate-800 hover:text-brand-600 break-words"
                    >
                      {item.productName}
                    </Link>
                  ) : (
                    <p className="text-sm font-medium text-slate-800 break-words">{item.productName}</p>
                  )}
                  <p className="text-xs text-slate-500">
                    {item.variantName ? `${item.variantName} · ` : ""}
                    {item.quantity} × {formatCurrency(item.price)}
                  </p>
                </div>
                <p className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                  {formatCurrency(item.subtotal)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="rounded-xl bg-slate-50 p-4 text-sm grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Delivery address</dt>
              <dd className="text-slate-800 break-words">{order.address}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Payment</dt>
              <dd className="text-slate-800">Cash on Delivery</dd>
              <dt className="text-xs text-slate-500 mt-2">Phone</dt>
              <dd className="text-slate-800">{order.phone}</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </article>
  );
}

function Progress({ status }) {
  if (status === "CANCELLED") {
    return (
      <p className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-800">
        This order was cancelled.
      </p>
    );
  }

  const current = STEPS.indexOf(status);

  return (
    <ol className="isolate grid grid-cols-4" aria-label="Order progress">
      {STEPS.map((step, i) => (
        <li key={step} aria-current={i === current ? "step" : undefined} className="relative text-center">
          {i > 0 ? (
            <span
              aria-hidden="true"
              className={`absolute top-3 right-1/2 h-0.5 w-full ${i <= current ? "bg-emerald-500" : "bg-slate-200"}`}
            />
          ) : null}
          <span
            aria-hidden="true"
            className={`relative z-10 mx-auto flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
              i <= current ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
            }`}
          >
            {i <= current ? "✓" : i + 1}
          </span>
          <span
            className={`mt-1.5 block text-[10px] sm:text-xs ${
              i === current ? "font-bold text-slate-900" : "text-slate-500"
            }`}
          >
            {LABELS[step]}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Thumb({ item }) {
  const image = item.product?.images?.[0];
  const [failed, setFailed] = useState(false);

  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-lg">
      {image && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={publicUploadUrl(image)} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        "📦"
      )}
    </span>
  );
}
