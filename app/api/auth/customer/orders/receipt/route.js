import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSessionFromRequest } from "@/lib/auth";
import { toPlain } from "@/lib/utils";
import { buildOrderReceiptHtml } from "@/lib/mail";
import { buildOrdersPdfBuffer } from "@/lib/orderPdf";
import { MAX_RECEIPT_ORDERS } from "@/lib/orderReceipt";

/**
 * The signed-in customer's receipts for ?ids=1,2,3.
 * ?format=print returns a page that opens the print dialog; otherwise a PDF download.
 */
export async function GET(request) {
  const session = getCustomerSessionFromRequest(request);
  if (!session?.customerId) {
    return NextResponse.json({ error: "Sign in to view your orders." }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const ids = [...new Set((searchParams.get("ids") || "").split(",").map(Number))].filter(
    (id) => Number.isInteger(id) && id > 0
  );
  if (!ids.length || ids.length > MAX_RECEIPT_ORDERS) {
    return NextResponse.json({ error: `Choose 1 to ${MAX_RECEIPT_ORDERS} orders.` }, { status: 400 });
  }

  const found = await prisma.order.findMany({
    where: { id: { in: ids }, customerId: session.customerId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: { items: { orderBy: { id: "asc" } } },
  });
  if (found.length !== ids.length) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const orders = toPlain(found).map((order) => ({
    ...order,
    // "Shipped" is retired; show older orders the same way the order list does.
    status: order.status === "SHIPPED" ? "PROCESSING" : order.status,
  }));
  const filename = orders.length === 1 ? `order-${orders[0].orderNumber}` : `agmoo-${orders.length}-orders`;

  if (searchParams.get("format") === "print") {
    return new NextResponse(buildPrintHtml(orders), {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" },
    });
  }

  return new NextResponse(await buildOrdersPdfBuffer(orders), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}

/** The emailed receipt layout, one per printed page. */
function buildPrintHtml(orders) {
  const receipts = orders
    .map((order) => {
      const html = buildOrderReceiptHtml(order, { variant: "receipt" });
      return `<section class="receipt">${html.slice(html.indexOf(">", html.indexOf("<body")) + 1, html.lastIndexOf("</body>"))}</section>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Agmoo order receipt</title>
  <style>
    body { margin: 0; background: #fff5f5; font-family: Arial, Helvetica, sans-serif; color: #0b1220;
      -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .bar { position: sticky; top: 0; display: flex; justify-content: center; padding: 12px; background: #fff; border-bottom: 1px solid #e2e8f0; }
    .bar button { min-height: 44px; padding: 0 28px; border: 0; border-radius: 12px; background: #dc2626; color: #fff; font-size: 15px; font-weight: bold; }
    @media print {
      .bar { display: none; }
      body { background: #fff; }
      .receipt { break-after: page; }
      .receipt:last-child { break-after: auto; }
    }
  </style>
</head>
<body>
  <div class="bar"><button type="button" onclick="window.print()">Print</button></div>
  ${receipts}
  <script>window.addEventListener("load", function () { window.print(); });</script>
</body>
</html>`;
}
