import fs from "fs";
import PDFDocument from "pdfkit";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  BILL_DOCUMENT_TYPE,
  billPdfLogoPath,
  billWarrantyDisclaimer,
  normalizeBillBrand,
} from "@/lib/billDocument";

const RED = "#dc2626";
const INK = "#0b1220";
const MUTED = "#64748b";
const BORDER = "#e2e8f0";
const WARRANT_BG = "#fef2f2";
const META_BG = "#f8fafc";

function productSourceLabel(bill) {
  return bill.isCustomProduct ? "Custom product" : "Agmoo catalog";
}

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

    doc.fillColor(MUTED).fontSize(8).text("PRODUCT", margin, y);
    y += 14;
    drawRoundedRect(doc, margin, y, contentWidth, 52, 8, META_BG, BORDER);
    doc.fillColor(MUTED).fontSize(8).text("DESCRIPTION", margin + 14, y + 10);
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(13).text(bill.productName, margin + 14, y + 24, {
      width: contentWidth * 0.45,
    });
    doc.font("Helvetica");
    doc.fillColor(MUTED).fontSize(8).text("PRICE", margin + contentWidth * 0.48, y + 10);
    doc.fillColor(RED).font("Helvetica-Bold").fontSize(12).text(formatCurrency(bill.productPrice), margin + contentWidth * 0.48, y + 24);
    doc.font("Helvetica");
    doc.fillColor(MUTED).fontSize(8).text("SOURCE", margin + contentWidth * 0.72, y + 10);
    doc.fillColor(INK).fontSize(10).text(productSourceLabel(bill), margin + contentWidth * 0.72, y + 24);

    y += 68;

    const warrantyH = 88;
    drawRoundedRect(doc, margin, y, contentWidth, warrantyH, 8, WARRANT_BG, "#fecaca");
    doc.fillColor("#b91c1c").font("Helvetica-Bold").fontSize(11).text("Warranty certificate — 1 year", margin + 16, y + 14);
    doc.font("Helvetica").fillColor("#7f1d1d").fontSize(9).text(
      "Valid manufacturer warranty period for the product listed above.",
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