import {
  MAX_BILL_AMOUNT,
  MAX_BILL_ITEMS,
  MAX_ITEM_QUANTITY,
  billItemsTotal,
} from "@/lib/billItems";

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

  const rawItems = Array.isArray(data.items) ? data.items : [];
  const itemRows = [];
  const items = rawItems.slice(0, MAX_BILL_ITEMS).map((raw, index) => {
    const rowErrors = {};
    const productName = String(raw?.productName || "").trim();
    if (!productName) rowErrors.productName = "Select or enter a product";
    else if (productName.length > 191) rowErrors.productName = "Product name is too long";
    const unitPrice = Number(raw?.unitPrice);
    if (String(raw?.unitPrice ?? "") === "" || !(unitPrice >= 0 && unitPrice <= MAX_BILL_AMOUNT)) {
      rowErrors.unitPrice = "Valid price is required";
    }
    const quantity = Number(raw?.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) {
      rowErrors.quantity = `Quantity must be 1 to ${MAX_ITEM_QUANTITY}`;
    }
    if (Object.keys(rowErrors).length) itemRows[index] = rowErrors;
    return {
      productId: Number(raw?.productId) || null,
      productName,
      unitPrice,
      quantity,
      isCustomProduct: Boolean(raw?.isCustomProduct),
    };
  });

  if (!rawItems.length) errors.items = "Add at least one product";
  else if (rawItems.length > MAX_BILL_ITEMS) errors.items = `A bill can have up to ${MAX_BILL_ITEMS} products`;
  else if (itemRows.length) errors.itemRows = itemRows;
  else if (billItemsTotal(items) > MAX_BILL_AMOUNT) errors.items = "Bill total is too large";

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
    items,
  } };
}

export { buildBillHtml } from "@/lib/billDocument";