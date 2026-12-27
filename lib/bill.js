import { formatDate } from "@/lib/utils";

export function generateBillNumber() {
  const date = new Date();
  const y = date.getFullYear().toString().slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const random = Math.floor(1000 + Math.random() * 9000);
  return `WB-${y}${m}${d}-${random}`;
}

export function startOfDay(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  return d;
}

export function computeWarrantyDates(billDateInput) {
  const start = startOfDay(billDateInput);
  if (!start) return null;
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + 1);
  return { warrantyStartDate: start, warrantyEndDate: end };
}

export function validateDistributorBillPayload(data) {
  const errors = {};
  const billDate = data.billDate ? startOfDay(data.billDate) : startOfDay(new Date());
  if (!billDate) errors.billDate = "Invalid bill date";

  if (!String(data.shopkeeperName || "").trim()) errors.shopkeeperName = "Shopkeeper name is required";
  if (!String(data.shopName || "").trim()) errors.shopName = "Shop name is required";
  if (!String(data.shopPhone || "").trim()) errors.shopPhone = "Shop phone is required";
  if (!String(data.shopAddress || "").trim()) errors.shopAddress = "Shop address is required";

  const customerName = String(data.customerName || "").trim();
  const customerEmail = String(data.customerEmail || "").trim();
  const customerPhone = String(data.customerPhone || "").trim();
  if (!customerName) errors.customerName = "Customer name is required";
  if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    errors.customerEmail = "A valid customer email is required";
  }
  if (!customerPhone) errors.customerPhone = "Customer phone is required";

  const productName = String(data.productName || "").trim();
  if (!productName) errors.productName = "Select or enter a product";

  const warranty = billDate ? computeWarrantyDates(billDate) : null;
  if (!warranty) errors.billDate = "Could not calculate warranty dates";

  return { errors, billDate, warranty, normalized: {
    shopkeeperName: String(data.shopkeeperName || "").trim(),
    shopName: String(data.shopName || "").trim(),
    shopPhone: String(data.shopPhone || "").trim(),
    shopAddress: String(data.shopAddress || "").trim(),
    customerName,
    customerEmail,
    customerPhone,
    productName,
    productId: data.productId ? Number(data.productId) : null,
    isCustomProduct: Boolean(data.isCustomProduct),
  } };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildBillHtml(bill) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Warranty Bill ${escapeHtml(bill.billNumber)}</title>
  <style>
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; background: #fff5f5; }
  .wrap { max-width: 720px; margin: 24px auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }
  .head { background: #dc2626; color: #fff; padding: 28px 32px; }
  .head h1 { margin: 0; font-size: 24px; }
  .badge { display: inline-block; margin-top: 10px; background: #fff; color: #dc2626; font-size: 11px; font-weight: bold; letter-spacing: 1px; padding: 6px 12px; border-radius: 999px; }
  .body { padding: 28px 32px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .block h3 { margin: 0 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; }
  .block p { margin: 0; line-height: 1.5; }
  .warranty { margin-top: 24px; padding: 16px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; }
  .foot { padding: 20px 32px; background: #f8fafc; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  @media print { body { background: #fff; } .wrap { margin: 0; border: none; box-shadow: none; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="head">
      <h1>Agmoo Warranty Bill</h1>
      <span class="badge">${escapeHtml(bill.billNumber)}</span>
    </div>
    <div class="body">
      <p style="margin-top:0;color:#64748b;">Bill date: <strong style="color:#0f172a;">${escapeHtml(formatDate(bill.billDate))}</strong></p>
      <div class="grid">
        <div class="block">
          <h3>Shop / distributor</h3>
          <p><strong>${escapeHtml(bill.shopkeeperName)}</strong><br />
          ${escapeHtml(bill.shopName)}<br />
          ${escapeHtml(bill.shopPhone)}<br />
          ${escapeHtml(bill.shopAddress)}</p>
        </div>
        <div class="block">
          <h3>Customer</h3>
          <p><strong>${escapeHtml(bill.customerName)}</strong><br />
          ${escapeHtml(bill.customerEmail)}<br />
          ${escapeHtml(bill.customerPhone)}</p>
        </div>
      </div>
      <div class="block" style="margin-top:24px;">
        <h3>Product</h3>
        <p style="font-size:18px;font-weight:bold;">${escapeHtml(bill.productName)}</p>
      </div>
      <div class="warranty">
        <h3 style="margin:0 0 8px;color:#b91c1c;">One-year warranty</h3>
        <p style="margin:0;">Start: <strong>${escapeHtml(formatDate(bill.warrantyStartDate))}</strong><br />
        Expires: <strong>${escapeHtml(formatDate(bill.warrantyEndDate))}</strong></p>
      </div>
    </div>
    <div class="foot">
      This document is a record of warranty coverage issued by the authorized distributor. Keep this bill for warranty claims.
    </div>
  </div>
</body>
</html>`;
}