// Shared by the bill form (client) and the bill documents (server). Keep it free of server imports.

export const MAX_BILL_ITEMS = 20;
export const MAX_ITEM_QUANTITY = 999;
export const MAX_BILL_AMOUNT = 99999999.99; // DECIMAL(10, 2)

/** Bills created before multi-item support have no item rows; their product sits on the bill itself. */
export function getBillItems(bill) {
  if (bill.items?.length) return bill.items;
  return [
    {
      productId: bill.productId,
      productName: bill.productName,
      unitPrice: bill.productPrice,
      quantity: 1,
      isCustomProduct: bill.isCustomProduct,
    },
  ];
}

export function billItemsTotal(items) {
  const cents = items.reduce(
    (sum, item) => sum + Math.round((Number(item.unitPrice) || 0) * 100) * (Number(item.quantity) || 0),
    0
  );
  return cents / 100;
}

/** One-line description stored on the bill row, e.g. "Charger + 2 more". */
export function summarizeBillItems(items) {
  const suffix = items.length > 1 ? ` + ${items.length - 1} more` : "";
  return `${items[0].productName.slice(0, 191 - suffix.length)}${suffix}`;
}
