import PDFDocument from "pdfkit";
import { formatDate } from "@/lib/utils";

export function buildBillPdfBuffer(bill) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fillColor("#dc2626").fontSize(22).text("Agmoo Warranty Bill", { align: "left" });
    doc.moveDown(0.3);
    doc.fillColor("#0f172a").fontSize(11).text(`Bill number: ${bill.billNumber}`);
    doc.text(`Bill date: ${formatDate(bill.billDate)}`);
    doc.moveDown();

    doc.fontSize(10).fillColor("#64748b").text("SHOP / DISTRIBUTOR", { underline: false });
    doc.fillColor("#0f172a").fontSize(11);
    doc.text(bill.shopkeeperName);
    doc.text(bill.shopName);
    doc.text(bill.shopPhone);
    doc.text(bill.shopAddress);
    doc.moveDown();

    doc.fillColor("#64748b").fontSize(10).text("CUSTOMER");
    doc.fillColor("#0f172a").fontSize(11);
    doc.text(bill.customerName);
    doc.text(bill.customerEmail);
    doc.text(bill.customerPhone);
    doc.moveDown();

    doc.fillColor("#64748b").fontSize(10).text("PRODUCT");
    doc.font("Helvetica-Bold").fillColor("#0f172a").fontSize(13).text(bill.productName);
    doc.font("Helvetica");
    doc.moveDown();

    doc.fillColor("#b91c1c").fontSize(12).text("One-year warranty");
    doc.fillColor("#0f172a").fontSize(11);
    doc.text(`Start: ${formatDate(bill.warrantyStartDate)}`);
    doc.text(`Expires: ${formatDate(bill.warrantyEndDate)}`);
    doc.moveDown();
    doc.fontSize(9).fillColor("#64748b").text(
      "Keep this bill for warranty claims. Issued by the authorized Agmoo distributor named above.",
      { align: "left" }
    );

    doc.end();
  });
}