import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { toPlain } from "@/lib/utils";
import { requireActiveDistributorFromRequest } from "@/lib/distributorAuth";
import { buildBillHtml } from "@/lib/billDocument";
import { getSiteSettings, pickFooterFields } from "@/lib/siteSettings";

export async function GET(request, { params }) {
  const auth = await requireActiveDistributorFromRequest(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const bill = await prisma.distributorBill.findUnique({
    where: { id: Number(id) },
    include: { items: { orderBy: { id: "asc" } } },
  });
  if (!bill || bill.distributorId !== auth.customer.id) {
    return NextResponse.json({ error: "Bill not found" }, { status: 404 });
  }

  const plain = toPlain(bill);
  const brand = pickFooterFields(await getSiteSettings());
  const html = buildBillHtml(plain, { brand });

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}