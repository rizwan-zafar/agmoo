import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSessionFromRequest } from "@/lib/auth";
import { normalizeDistributorPriceTiers } from "@/lib/product";
import { toPlain } from "@/lib/utils";

export async function GET(request) {
  const session = getCustomerSessionFromRequest(request);
  if (!session?.customerId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const customer = await prisma.customer.findUnique({
    where: { id: session.customerId },
    select: { role: true, status: true },
  });
  if (!customer || customer.status !== "ACTIVE" || customer.role !== "DISTRIBUTOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const idsParam = request.nextUrl.searchParams.get("ids") || "";
  const ids = [...new Set(idsParam.split(",").map((id) => Number(id)).filter((id) => id > 0))];
  if (!ids.length) {
    return NextResponse.json({ tiersByProductId: {} });
  }

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, distributorPriceTiers: true },
  });

  const tiersByProductId = {};
  for (const product of products) {
    const tiers = normalizeDistributorPriceTiers(product.distributorPriceTiers);
    if (tiers.length) tiersByProductId[product.id] = tiers;
  }

  return NextResponse.json({ tiersByProductId: toPlain(tiersByProductId) });
}