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
  const productPrice = Number(data.productPrice);
  if (data.productPrice === undefined || data.productPrice === "" || Number.isNaN(productPrice) || productPrice < 0) {
    errors.productPrice = "Valid product price is required";
  }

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
    productPrice,
    productId: data.productId ? Number(data.productId) : null,
    isCustomProduct: Boolean(data.isCustomProduct),
  } };
}

export { buildBillHtml } from "@/lib/billDocument";