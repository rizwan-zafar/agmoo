"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import PageBanner from "@/components/common/PageBanner";
import Input from "@/components/common/Input";
import Textarea from "@/components/common/Textarea";
import Button from "@/components/common/Button";
import Spinner from "@/components/common/Spinner";
import { useCustomerSession } from "@/components/account/useCustomerSession";
import CustomerAuthLayout from "@/components/account/CustomerAuthLayout";
import CustomerAuthPanel from "@/components/account/CustomerAuthPanel";
import ProductSearchField from "@/components/bills/ProductSearchField";
import { useToast } from "@/components/common/ToastContext";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MAX_BILL_ITEMS, MAX_ITEM_QUANTITY, billItemsTotal } from "@/lib/billItems";

function todayInputValue() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function emptyItem(key) {
  return { key, productName: "", productId: null, isCustomProduct: false, unitPrice: "", quantity: "1" };
}

export default function GenerateBillPage() {
  const { customer, loading, refresh } = useCustomerSession();
  const { showToast } = useToast();
  const idempotencyKeyRef = useRef(
    typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `bill-${Date.now()}`
  );

  const [form, setForm] = useState(() => ({
    billDate: todayInputValue(),
    shopkeeperName: "",
    shopName: "",
    shopPhone: "",
    shopAddress: "",
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    items: [emptyItem(0)],
  }));
  const nextItemKeyRef = useRef(1);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [lastBill, setLastBill] = useState(null);

  const isDistributor = customer?.role === "DISTRIBUTOR" && customer?.status === "ACTIVE";

  useEffect(() => {
    if (!isDistributor || !customer) return;
    setForm((f) => ({
      ...f,
      shopkeeperName: f.shopkeeperName || customer.name || "",
      shopName: f.shopName || customer.shopName || "",
      shopPhone: f.shopPhone || customer.phone || "",
      shopAddress: f.shopAddress || customer.address || "",
    }));
  }, [isDistributor, customer]);

  const warrantyPreview = useMemo(() => {
    const start = new Date(form.billDate);
    if (Number.isNaN(start.getTime())) return null;
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setFullYear(end.getFullYear() + 1);
    return { start, end };
  }, [form.billDate]);

  const addItem = () => {
    const item = emptyItem(nextItemKeyRef.current++);
    setForm((f) => ({ ...f, items: [...f.items, item] }));
  };

  const removeItem = (key) => {
    setForm((f) => ({ ...f, items: f.items.filter((item) => item.key !== key) }));
    // Errors are indexed by row, so drop them when rows move.
    setErrors((e) => ({ ...e, itemRows: undefined }));
  };

  const updateItem = (key, changes) => {
    setForm((f) => ({
      ...f,
      items: f.items.map((item) => (item.key === key ? { ...item, ...changes } : item)),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrors({});

    try {
      const res = await fetch("/api/distributor-bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, idempotencyKey: idempotencyKeyRef.current }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        showToast(data.error || "Could not generate bill", "error");
        setSubmitting(false);
        return;
      }

      setLastBill(data.bill);
      if (data.emailSent) {
        showToast(`Bill ${data.bill.billNumber} saved and emailed to the customer.`);
      } else {
        showToast(
          data.emailError
            ? `Bill saved. Email failed: ${data.emailError}`
            : `Bill ${data.bill.billNumber} saved.`,
          data.emailError ? "error" : "success"
        );
      }
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `bill-${Date.now()}`;
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container-app py-16">
        <Spinner label="Loading..." />
      </div>
    );
  }

  if (!customer) {
    return (
      <div>
        <PageBanner
          title="Generate warranty bill"
          subtitle="Sign in with your approved distributor account to create customer bills."
        />
        <div className="container-app max-w-xl pb-12">
          <CustomerAuthLayout compact>
            <CustomerAuthPanel
              loginSubmitLabel="Sign in"
              registerSubmitLabel="Apply as distributor"
              showIntro={false}
              onSuccess={() => refresh()}
            />
          </CustomerAuthLayout>
        </div>
      </div>
    );
  }

  if (!isDistributor) {
    return (
      <div className="container-app py-16 max-w-lg">
        <h1 className="font-display text-2xl font-bold text-stone-800">Distributors only</h1>
        <p className="text-stone-600 mt-2">
          Warranty bill generation is available to approved distributor accounts.
        </p>
        <Button as={Link} href="/account" className="mt-6">
          Back to account
        </Button>
      </div>
    );
  }

  return (
    <div>
      <PageBanner
        title="Generate warranty bill"
        subtitle="Create a one-year warranty bill for your customer — email and PDF included."
      />
      <div className="container-app pb-12 max-w-3xl">
        <div className="flex flex-wrap gap-3 mb-6">
          <Button as={Link} href="/account/bills" variant="secondary">
            Bill history
          </Button>
        </div>

        {lastBill ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 mb-8">
            <p className="font-semibold text-emerald-900">Bill {lastBill.billNumber} created</p>
            <p className="text-sm text-emerald-800 mt-1">
              Customer: {lastBill.customerName} · {lastBill.productName} · Total: {formatCurrency(lastBill.productPrice)}
            </p>
            <div className="flex flex-wrap gap-3 mt-4">
              <Button
                as="a"
                href={`/api/distributor-bills/${lastBill.id}/preview`}
                target="_blank"
                rel="noopener noreferrer"
              >
                View bill
              </Button>
              <Button
                as="a"
                href={`/api/distributor-bills/${lastBill.id}/pdf`}
                variant="secondary"
              >
                Download PDF
              </Button>
              <Button type="button" variant="secondary" onClick={() => setLastBill(null)}>
                Create another
              </Button>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="rounded-2xl border border-stone-200 bg-white p-6 flex flex-col gap-5">
          <Input
            label="Bill generation date"
            type="date"
            value={form.billDate}
            onChange={(e) => setForm((f) => ({ ...f, billDate: e.target.value }))}
            error={errors.billDate}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Shopkeeper name"
              value={form.shopkeeperName}
              onChange={(e) => setForm((f) => ({ ...f, shopkeeperName: e.target.value }))}
              error={errors.shopkeeperName}
              required
            />
            <Input
              label="Shop name"
              value={form.shopName}
              onChange={(e) => setForm((f) => ({ ...f, shopName: e.target.value }))}
              error={errors.shopName}
              required
            />
            <Input
              label="Shop phone"
              value={form.shopPhone}
              onChange={(e) => setForm((f) => ({ ...f, shopPhone: e.target.value }))}
              error={errors.shopPhone}
              required
            />
            <div className="sm:col-span-2">
              <Textarea
                label="Shop address"
                rows={3}
                value={form.shopAddress}
                onChange={(e) => setForm((f) => ({ ...f, shopAddress: e.target.value }))}
                error={errors.shopAddress}
                required
              />
            </div>
          </div>

          <hr className="border-stone-100" />

          <Input
            label="Customer name"
            value={form.customerName}
            onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
            error={errors.customerName}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Customer email"
              type="email"
              value={form.customerEmail}
              onChange={(e) => setForm((f) => ({ ...f, customerEmail: e.target.value }))}
              error={errors.customerEmail}
              required
            />
            <Input
              label="Customer phone"
              value={form.customerPhone}
              onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))}
              error={errors.customerPhone}
              required
            />
          </div>

          <hr className="border-stone-100" />

          <div className="flex flex-col gap-4">
            <p className="font-semibold text-stone-800">Products</p>
            {form.items.map((item, index) => {
              const rowErrors = errors.itemRows?.[index] || {};
              return (
                <div key={item.key} className="rounded-xl border border-stone-200 p-4 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-stone-500">Item {index + 1}</p>
                    {form.items.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="text-sm font-semibold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <ProductSearchField
                    value={item.productName}
                    productId={item.productId}
                    error={rowErrors.productName}
                    onSelect={(payload) => updateItem(item.key, payload)}
                    onCustomChange={(payload) => updateItem(item.key, payload)}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id={`unitPrice-${item.key}`}
                      label="Unit price (Rs.)"
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.key, { unitPrice: e.target.value })}
                      error={rowErrors.unitPrice}
                      required
                    />
                    <Input
                      id={`quantity-${item.key}`}
                      label="Quantity"
                      type="number"
                      min="1"
                      max={MAX_ITEM_QUANTITY}
                      step="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.key, { quantity: e.target.value })}
                      error={rowErrors.quantity}
                      required
                    />
                  </div>
                </div>
              );
            })}
            {errors.items ? <p className="text-xs text-red-600">{errors.items}</p> : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={addItem}
                disabled={form.items.length >= MAX_BILL_ITEMS}
              >
                + Add another product
              </Button>
              <p className="font-semibold text-stone-800">
                Total: {formatCurrency(billItemsTotal(form.items))}
              </p>
            </div>
          </div>

          {warrantyPreview ? (
            <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-900">
              <p className="font-semibold">Warranty (1 year, automatic)</p>
              <p className="mt-1">
                Start: {formatDate(warrantyPreview.start)} · Expires: {formatDate(warrantyPreview.end)}
              </p>
            </div>
          ) : null}

          <Button type="submit" size="lg" loading={submitting} disabled={submitting}>
            Generate bill
          </Button>
        </form>
      </div>
    </div>
  );
}