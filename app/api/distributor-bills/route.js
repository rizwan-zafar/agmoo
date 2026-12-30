import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { toPlain } from "@/lib/utils";
import { requireActiveDistributorFromRequest } from "@/lib/distributorAuth";
import {
  buildBillHtml,
  generateBillNumber,
  validateDistributorBillPayload,
} from "@/lib/bill";
import { sendBillEmail } from "@/lib/mail";
import { getSiteSettings, pickFooterFields } from "@/lib/siteSettings";
import { hasErrors } from "@/lib/validation";
import { billItemsTotal, summarizeBillItems } from "@/lib/billItems";

export async function GET(request) {
  const auth = await requireActiveDistributorFromRequest(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const bills = await prisma.distributorBill.findMany({
    where: { distributorId: auth.customer.id },
    orderBy: { createdAt: "desc" },
    include: { items: { orderBy: { id: "asc" } } },
    take: 100,
  });

  return NextResponse.json({ bills: toPlain(bills) });
}

export async function POST(request) {
  const auth = await requireActiveDistributorFromRequest(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const data = await request.json();
  const idempotencyKey = String(data.idempotencyKey || "").trim() || null;

  if (idempotencyKey) {
    const existing = await prisma.distributorBill.findUnique({
      where: { idempotencyKey },
      include: { items: { orderBy: { id: "asc" } } },
    });
    if (existing) {
      if (existing.distributorId !== auth.customer.id) {
        return NextResponse.json({ error: "Invalid request" }, { status: 409 });
      }
      return NextResponse.json({
        bill: toPlain(existing),
        emailSent: Boolean(existing.emailSentAt),
        duplicate: true,
      });
    }
  }

  const { errors, billDate, warranty, normalized } = validateDistributorBillPayload(data);
  if (hasErrors(errors) || !warranty) {
    return NextResponse.json({ error: "Validation failed", errors }, { status: 422 });
  }

  const { items } = normalized;
  const productIds = [...new Set(items.map((item) => item.productId).filter(Boolean))];
  if (productIds.length) {
    const found = await prisma.product.findMany({
      where: { id: { in: productIds }, status: "ACTIVE" },
      select: { id: true },
    });
    if (found.length !== productIds.length) {
      return NextResponse.json(
        { error: "Validation failed", errors: { items: "A selected product is no longer available" } },
        { status: 422 }
      );
    }
  }

  let emailSent = false;
  let emailError = null;

  const bill = await prisma.distributorBill.create({
    data: {
      billNumber: generateBillNumber(),
      idempotencyKey,
      distributorId: auth.customer.id,
      billDate,
      shopkeeperName: normalized.shopkeeperName,
      shopName: normalized.shopName,
      shopPhone: normalized.shopPhone,
      shopAddress: normalized.shopAddress,
      customerName: normalized.customerName,
      customerEmail: normalized.customerEmail,
      customerPhone: normalized.customerPhone,
      // Summary of the item rows, used by list views.
      productId: items[0].productId,
      productName: summarizeBillItems(items),
      productPrice: billItemsTotal(items),
      isCustomProduct: items.every((item) => item.isCustomProduct),
      items: { create: items },
      warrantyStartDate: warranty.warrantyStartDate,
      warrantyEndDate: warranty.warrantyEndDate,
    },
    include: { items: { orderBy: { id: "asc" } } },
  });

  const plain = toPlain(bill);
  const brand = pickFooterFields(await getSiteSettings());
  const html = buildBillHtml(plain, { brand });
  const mailResult = await sendBillEmail(plain, html);
  if (mailResult.sent) {
    await prisma.distributorBill.update({
      where: { id: bill.id },
      data: { emailSentAt: new Date() },
    });
    emailSent = true;
  } else {
    emailError = mailResult.error || "Email could not be sent";
  }

  return NextResponse.json(
    {
      bill: toPlain({ ...bill, emailSentAt: emailSent ? new Date() : null }),
      emailSent,
      emailError,
    },
    { status: 201 }
  );
}