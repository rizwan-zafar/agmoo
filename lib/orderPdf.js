import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { formatCurrency, formatDateTime } from "@/lib/utils";

const RED = "#dc2626";
const INK = "#0b1220";
const MUTED = "#64748b";
const BORDER = "#e2e8f0";
const BG = "#f8fafc";
const MARGIN = 50;

/** One PDF for one or several orders; every order starts on its own page. */
export function buildOrdersPdfBuffer(orders) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 0, size: "A4", autoFirstPage: false });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    orders.forEach((order) => drawOrder(doc, order));
    doc.end();
  });
}

function drawOrder(doc, order) {
  doc.addPage();
  const width = doc.page.width - MARGIN * 2;
  const bottom = doc.page.height - MARGIN;

  doc.rect(0, 0, doc.page.width, 100).fill(RED);
  const logo = path.join(process.cwd(), "public", "images", "logo.jpg");
  if (fs.existsSync(logo)) doc.image(logo, MARGIN, 20, { height: 30 });
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(20).text("Order receipt", MARGIN, 62);

  let y = 124;
  const field = (label, value, x, w) => {
    doc.font("Helvetica").fontSize(8).fillColor(MUTED).text(label, x, y);
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text(value, x, y + 13, { width: w - 10 });
  };
  const half = width / 2;
  field("ORDER NUMBER", order.orderNumber, MARGIN, half);
  field("ORDER DATE", formatDateTime(order.createdAt), MARGIN + half, half);
  y += 38;
  field("PAYMENT", "Cash on Delivery", MARGIN, half);
  field("STATUS", order.status, MARGIN + half, half);
  y += 46;

  const nameW = width * 0.48;
  const cols = [
    { label: "QTY", x: MARGIN + width * 0.52, w: width * 0.08 },
    { label: "PRICE", x: MARGIN + width * 0.62, w: width * 0.16 },
    { label: "TOTAL", x: MARGIN + width * 0.8, w: width * 0.2 - 10 },
  ];

  const tableHeader = () => {
    doc.rect(MARGIN, y, width, 24).fillAndStroke(BG, BORDER);
    doc.font("Helvetica").fontSize(8).fillColor(MUTED).text("PRODUCT", MARGIN + 10, y + 9);
    cols.forEach((c) => doc.text(c.label, c.x, y + 9, { width: c.w, align: "right" }));
    y += 24;
  };

  // Returns true when the next block had to move to a new page.
  const ensureSpace = (height) => {
    if (y + height <= bottom) return false;
    doc.addPage();
    y = MARGIN;
    return true;
  };

  tableHeader();
  for (const item of order.items) {
    const name = item.variantName ? `${item.productName} (${item.variantName})` : item.productName;
    doc.font("Helvetica").fontSize(10);
    const rowH = doc.heightOfString(name, { width: nameW }) + 16;
    if (ensureSpace(rowH)) tableHeader();
    doc.rect(MARGIN, y, width, rowH).stroke(BORDER);
    doc.font("Helvetica").fontSize(10).fillColor(INK).text(name, MARGIN + 10, y + 8, { width: nameW });
    const values = [String(item.quantity), formatCurrency(item.price), formatCurrency(item.subtotal)];
    values.forEach((value, i) => doc.text(value, cols[i].x, y + 8, { width: cols[i].w, align: "right" }));
    y += rowH;
  }

  ensureSpace(30);
  doc.rect(MARGIN, y, width, 30).fillAndStroke(BG, BORDER);
  doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Grand total", MARGIN + 10, y + 10);
  doc.fillColor(RED).text(formatCurrency(order.totalAmount), MARGIN + width * 0.6, y + 10, {
    width: width * 0.4 - 10,
    align: "right",
  });
  y += 50;

  const details = [
    `Name: ${order.customerName}`,
    order.email ? `Email: ${order.email}` : null,
    `Phone: ${order.phone}`,
    `Address: ${order.address}`,
  ]
    .filter(Boolean)
    .join("\n");
  doc.font("Helvetica").fontSize(10);
  ensureSpace(doc.heightOfString(details, { width, lineGap: 3 }) + 20);
  doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Delivery details", MARGIN, y);
  doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(details, MARGIN, y + 18, { width, lineGap: 3 });
}
