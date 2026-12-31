// Shared by the order list (client) and the receipt route (server). Keep it free of server imports.

export const MAX_RECEIPT_ORDERS = 20;

export function orderReceiptUrl(ids, format = "pdf") {
  return `/api/auth/customer/orders/receipt?ids=${ids.join(",")}&format=${format}`;
}
