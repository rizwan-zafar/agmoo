import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSessionFromRequest } from "@/lib/auth";
import { toPlain } from "@/lib/utils";

/** The signed-in customer's own orders, newest first. */
export async function GET(request) {
  const session = getCustomerSessionFromRequest(request);
  if (!session?.customerId) {
    return NextResponse.json({ error: "Sign in to view your orders." }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const page = Math.max(1, Math.trunc(Number(searchParams.get("page"))) || 1);
  const pageSize = Math.min(20, Math.max(1, Math.trunc(Number(searchParams.get("pageSize"))) || 8));
  const where = { customerId: session.customerId };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        items: {
          orderBy: { id: "asc" },
          include: { product: { select: { slug: true, images: true, status: true } } },
        },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return NextResponse.json({
    orders: toPlain(orders),
    pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  });
}
