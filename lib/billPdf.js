import fs from "fs";
import PDFDocument from "pdfkit";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  BILL_DOCUMENT_TYPE,
  billPdfLogoPath,
  billWarrantyDisclaimer,
  normalizeBillBrand,
  productSourceLabel,
} from "@/lib/billDocument";
import { billItemsTotal, getBillItems } from "@/lib/billItems";

const RED = "#dc2626";
const INK = "#0b1220";
const MUTED = "#64748b";
const BORDER = "#e2e8f0";
const WARRANT_BG = "#fef2f2";
const META_BG = "#f8fafc";

function drawRoundedRect(doc, x, y, w, h, r, fill, stroke) {
  doc.roundedRect(x, y, w, h, r).fillAndStroke(fill, stroke);
}

export function buildBillPdfBuffer(bill, brandInput = {}) {
  const brand = normalizeBillBrand(brandInput);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 0, size: "A4" });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const margin = 50;
    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - margin * 2;
    const headerHeight = 110;

    doc.rect(0, 0, pageWidth, headerHeight).fill(RED);

    const logoPath = billPdfLogoPath();
    let textTop = 36;
    if (fs.existsSync(logoPath)) {
      try {
        doc.image(logoPath, margin, 22, { height: 32 });
        textTop = 62;
      } catch {
        textTop = 32;
      }
    }

    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(22).text("Warranty bill", margin, textTop);
    doc.font("Helvetica").fontSize(10).text(bill.billNumber, margin, textTop + 28, {
      width: contentWidth,
    });

    let y = headerHeight + 24;

    drawRoundedRect(doc, margin, y, contentWidth, 56, 8, META_BG, BORDER);
    const colW = contentWidth / 3;
    doc.fillColor(MUTED).fontSize(8).text("BILL NUMBER", margin + 14, y + 12, { width: colW - 20 });
    doc.fillColor(RED).font("Helvetica-Bold").fontSize(14).text(bill.billNumber, margin + 14, y + 26, {
      width: colW - 20,
    });
    doc.font("Helvetica");
    doc.fillColor(MUTED).fontSize(8).text("BILL DATE", margin + colW + 14, y + 12, { width: colW - 20 });
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(formatDate(bill.billDate), margin + colW + 14, y + 26, {
      width: colW - 20,
    });
    doc.font("Helvetica");
    doc.fillColor(MUTED).fontSize(8).text("DOCUMENT", margin + colW * 2 + 14, y + 12, { width: colW - 20 });
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(9).text(BILL_DOCUMENT_TYPE, margin + colW * 2 + 14, y + 26, {
      width: colW - 20,
    });
    doc.font("Helvetica");

    y += 72;

    const halfW = (contentWidth - 12) / 2;
    const partyH = 118;
    drawRoundedRect(doc, margin, y, halfW, partyH, 8, "#ffffff", BORDER);
    drawRoundedRect(doc, margin + halfW + 12, y, halfW, partyH, 8, "#ffffff", BORDER);

    const partyText = (x, title, lines) => {
      doc.fillColor(MUTED).fontSize(8).text(title, x + 14, y + 12);
      doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(lines[0], x + 14, y + 28, { width: halfW - 28 });
      doc.font("Helvetica").fillColor(MUTED).fontSize(10);
      doc.text(lines.slice(1).join("\n"), x + 14, y + 46, { width: halfW - 28, lineGap: 2 });
    };

    partyText(margin, "SOLD BY", [
      bill.shopkeeperName,
      bill.shopName,
      bill.shopPhone,
      bill.shopAddress,
    ]);
    partyText(margin + halfW + 12, "CUSTOMER", [
      bill.customerName,
      bill.customerEmail,
      bill.customerPhone,
    ]);

    y += partyH + 16;

    const items = getBillItems(bill);
    const pageBottom = doc.page.height - margin;
    const nameW = contentWidth * 0.46;
    const cols = [
      { x: margin + contentWidth * 0.5, w: contentWidth * 0.08 },
      { x: margin + contentWidth * 0.6, w: contentWidth * 0.17 },
      { x: margin + contentWidth * 0.79, w: contentWidth * 0.21 - 14 },
    ];

    // Start a new page when the next block would run off this one.
    const ensureSpace = (height) => {
      if (y + height <= pageBottom) return false;
      doc.addPage();
      y = margin;
      return true;
    };

    const tableHeader = () => {
      doc.rect(margin, y, contentWidth, 24).fillAndStroke(META_BG, BORDER);
      doc.fillColor(MUTED).font("Helvetica").fontSize(8).text("DESCRIPTION", margin + 14, y + 9);
      ["QTY", "PRICE", "AMOUNT"].forEach((label, i) => {
        doc.text(label, cols[i].x, y + 9, { width: cols[i].w, align: "right" });
      });
      y += 24;
    };

    doc.fillColor(MUTED).fontSize(8).text("PRODUCTS", margin, y);
    y += 14;
    tableHeader();

    items.forEach((item) => {
      doc.font("Helvetica-Bold").fontSize(11);
      const nameH = doc.heightOfString(item.productName, { width: nameW });
      const rowH = nameH + 28;
      if (ensureSpace(rowH)) tableHeader();
      doc.rect(margin, y, contentWidth, rowH).stroke(BORDER);
      doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(item.productName, margin + 14, y + 8, {
        width: nameW,
      });
      doc.font("Helvetica").fillColor(MUTED).fontSize(8).text(productSourceLabel(item), margin + 14, y + nameH + 12);
      const values = [
        String(item.quantity),
        formatCurrency(item.unitPrice),
        formatCurrency(billItemsTotal([item])),
      ];
      doc.fillColor(INK).fontSize(10);
      values.forEach((value, i) => {
        doc.text(value, cols[i].x, y + 8, { width: cols[i].w, align: "right" });
      });
      y += rowH;
    });

    ensureSpace(30);
    doc.rect(margin, y, contentWidth, 30).fillAndStroke(META_BG, BORDER);
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text("Total", cols[1].x, y + 10, {
      width: cols[1].w,
      align: "right",
    });
    doc.fillColor(RED).text(formatCurrency(billItemsTotal(items)), cols[2].x - 20, y + 10, {
      width: cols[2].w + 20,
      align: "right",
    });
    doc.font("Helvetica");

    y += 46;

    // Warranty box, disclaimer and footer stay together.
    ensureSpace(180);

    const warrantyH = 88;
    drawRoundedRect(doc, margin, y, contentWidth, warrantyH, 8, WARRANT_BG, "#fecaca");
    doc.fillColor("#b91c1c").font("Helvetica-Bold").fontSize(11).text("Warranty certificate — 1 year", margin + 16, y + 14);
    doc.font("Helvetica").fillColor("#7f1d1d").fontSize(9).text(
      "Valid manufacturer warranty period for the products listed above.",
      margin + 16,
      y + 30,
      { width: contentWidth - 32 }
    );
    doc.fillColor(MUTED).fontSize(8).text("WARRANTY STARTS", margin + 16, y + 50);
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(formatDate(bill.warrantyStartDate), margin + 16, y + 62);
    doc.font("Helvetica");
    doc.fillColor(MUTED).fontSize(8).text("WARRANTY EXPIRES", margin + contentWidth / 2, y + 50);
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(formatDate(bill.warrantyEndDate), margin + contentWidth / 2, y + 62);
    doc.font("Helvetica");

    y += warrantyH + 20;

    doc.fillColor(MUTED).fontSize(9).text(billWarrantyDisclaimer(), margin, y, {
      width: contentWidth,
      lineGap: 3,
    });
    y = doc.y + 12;
    doc.font("Helvetica-Bold").fillColor(MUTED).fontSize(9).text("Agmoo", margin, y, { continued: true });
    doc.font("Helvetica").text(
      ` · ${brand.footerAddress} · ${brand.footerPhone} · ${brand.footerEmail}`,
      { width: contentWidth }
    );

    doc.end();
  });
}