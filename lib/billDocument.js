import path from "path";
import { formatCurrency, formatDate } from "@/lib/utils";
import { billItemsTotal, getBillItems } from "@/lib/billItems";
import { DEFAULT_SITE_SETTINGS } from "@/lib/siteSettings";

export const BILL_DOCUMENT_TYPE = "12-month product warranty";

export function escapeBillHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function billLogoUrl() {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${base}/images/logo.jpg`;
}

export function billPdfLogoPath() {
  return path.join(process.cwd(), "public", "images", "logo.jpg");
}

export function normalizeBillBrand(brand = {}) {
  return {
    footerAddress: brand.footerAddress || DEFAULT_SITE_SETTINGS.footerAddress,
    footerPhone: brand.footerPhone || DEFAULT_SITE_SETTINGS.footerPhone,
    footerEmail: brand.footerEmail || DEFAULT_SITE_SETTINGS.footerEmail,
  };
}

export function billWarrantyDisclaimer() {
  return (
    "This document is your official warranty record. Keep it for any warranty claim. " +
    "Coverage is issued by the authorized Agmoo distributor named above."
  );
}

export function productSourceLabel(item) {
  return item.isCustomProduct ? "Custom product" : "Agmoo catalog";
}

export function buildBillHtml(bill, options = {}) {
  const brand = normalizeBillBrand(options.brand);
  const h = escapeBillHtml;
  const logoUrl = billLogoUrl();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Warranty Bill ${h(bill.billNumber)} | Agmoo</title>
  <style>
    @media print {
      body { background: #fff !important; }
      .print-outer { padding: 0 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#fff5f5;font-family:Arial,Helvetica,sans-serif;color:#0b1220;">
  <table role="presentation" class="print-outer" width="100%" cellpadding="0" cellspacing="0" style="background:#fff5f5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#dc2626;padding:28px 32px;text-align:center;">
              <img src="${h(logoUrl)}" alt="Agmoo" width="148" height="36" style="display:block;margin:0 auto 12px;height:36px;width:auto;border:0;" />
              <h1 style="margin:0;font-size:24px;line-height:1.3;color:#ffffff;font-weight:bold;">Warranty bill</h1>
              <p style="margin:12px 0 0;display:inline-block;background:#ffffff;color:#dc2626;font-size:11px;font-weight:bold;letter-spacing:1.2px;padding:6px 14px;border-radius:999px;">${h(bill.billNumber)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px 8px;color:#64748b;font-size:15px;line-height:1.6;">
              Your product is covered under Agmoo&apos;s authorized distributor warranty program. Details are below.
            </td>
          </tr>
          <tr>
            <td style="padding:8px 32px 16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
                <tr>
                  <td style="padding:14px 16px;width:33%;">
                    <p style="margin:0;font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.06em;">Bill number</p>
                    <p style="margin:4px 0 0;font-size:17px;font-weight:bold;color:#dc2626;">${h(bill.billNumber)}</p>
                  </td>
                  <td style="padding:14px 16px;width:33%;">
                    <p style="margin:0;font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.06em;">Bill date</p>
                    <p style="margin:4px 0 0;font-size:15px;font-weight:bold;color:#0b1220;">${h(formatDate(bill.billDate))}</p>
                  </td>
                  <td style="padding:14px 16px;width:34%;">
                    <p style="margin:0;font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.06em;">Document</p>
                    <p style="margin:4px 0 0;font-size:13px;font-weight:bold;color:#0b1220;">${h(BILL_DOCUMENT_TYPE)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width:50%;padding-right:8px;vertical-align:top;">
                    <table role="presentation" width="100%" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">
                      <tr>
                        <td style="padding:16px;">
                          <p style="margin:0 0 10px;font-size:11px;font-weight:bold;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Sold by</p>
                          <p style="margin:0;font-size:15px;font-weight:bold;color:#0b1220;">${h(bill.shopkeeperName)}</p>
                          <p style="margin:8px 0 0;font-size:14px;line-height:1.55;color:#475569;">
                            ${h(bill.shopName)}<br />
                            ${h(bill.shopPhone)}<br />
                            ${h(bill.shopAddress)}
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td style="width:50%;padding-left:8px;vertical-align:top;">
                    <table role="presentation" width="100%" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">
                      <tr>
                        <td style="padding:16px;">
                          <p style="margin:0 0 10px;font-size:11px;font-weight:bold;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Customer</p>
                          <p style="margin:0;font-size:15px;font-weight:bold;color:#0b1220;">${h(bill.customerName)}</p>
                          <p style="margin:8px 0 0;font-size:14px;line-height:1.55;color:#475569;">
                            ${h(bill.customerEmail)}<br />
                            ${h(bill.customerPhone)}
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 16px;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:bold;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Products</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <tr style="background:#f8fafc;">
                  <th align="left" style="padding:12px 10px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Description</th>
                  <th align="right" style="padding:12px 10px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Qty</th>
                  <th align="right" style="padding:12px 10px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Price</th>
                  <th align="right" style="padding:12px 10px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Amount</th>
                </tr>
                ${getBillItems(bill)
                  .map(
                    (item) => `<tr>
                  <td style="padding:12px 10px;border-top:1px solid #e2e8f0;font-size:15px;font-weight:bold;color:#0b1220;">${h(item.productName)}<br /><span style="font-size:12px;font-weight:normal;color:#64748b;">${h(productSourceLabel(item))}</span></td>
                  <td align="right" style="padding:12px 10px;border-top:1px solid #e2e8f0;font-size:14px;color:#475569;">${h(item.quantity)}</td>
                  <td align="right" style="padding:12px 10px;border-top:1px solid #e2e8f0;font-size:14px;color:#475569;">${h(formatCurrency(item.unitPrice))}</td>
                  <td align="right" style="padding:12px 10px;border-top:1px solid #e2e8f0;font-size:14px;font-weight:bold;color:#0b1220;">${h(formatCurrency(billItemsTotal([item])))}</td>
                </tr>`
                  )
                  .join("")}
                <tr style="background:#f8fafc;">
                  <td colspan="3" align="right" style="padding:12px 10px;border-top:1px solid #e2e8f0;font-size:14px;font-weight:bold;color:#0b1220;">Total</td>
                  <td align="right" style="padding:12px 10px;border-top:1px solid #e2e8f0;font-size:16px;font-weight:bold;color:#dc2626;">${h(formatCurrency(billItemsTotal(getBillItems(bill))))}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <p style="margin:0 0 6px;font-size:13px;font-weight:bold;color:#b91c1c;text-transform:uppercase;letter-spacing:0.06em;">Warranty certificate — 1 year</p>
                    <p style="margin:0 0 14px;font-size:13px;color:#7f1d1d;line-height:1.5;">Valid manufacturer warranty period for the products listed above.</p>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="width:50%;padding-right:8px;">
                          <p style="margin:0;font-size:11px;color:#94a3b8;text-transform:uppercase;">Warranty starts</p>
                          <p style="margin:4px 0 0;font-size:15px;font-weight:bold;color:#0b1220;">${h(formatDate(bill.warrantyStartDate))}</p>
                        </td>
                        <td style="width:50%;padding-left:8px;">
                          <p style="margin:0;font-size:11px;color:#94a3b8;text-transform:uppercase;">Warranty expires</p>
                          <p style="margin:4px 0 0;font-size:15px;font-weight:bold;color:#0b1220;">${h(formatDate(bill.warrantyEndDate))}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;">
              <p style="margin:0 0 10px;font-size:12px;line-height:1.6;color:#64748b;">${h(billWarrantyDisclaimer())}</p>
              <p style="margin:0;font-size:12px;color:#94a3b8;">
                <strong style="color:#475569;">Agmoo</strong> · ${h(brand.footerAddress)} · ${h(brand.footerPhone)} ·
                <a href="mailto:${h(brand.footerEmail)}" style="color:#dc2626;text-decoration:none;">${h(brand.footerEmail)}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}