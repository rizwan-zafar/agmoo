import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { toPlain } from "@/lib/utils";

export async function GET(request) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const role = searchParams.get("role");
  const status = searchParams.get("status");

  const where = {};
  if (role === "RETAIL" || role === "DISTRIBUTOR") where.role = role;
  if (status === "PENDING" || status === "ACTIVE" || status === "DECLINED" || status === "BLOCKED") {
    where.status = status;
  }

  const customers = await prisma.customer.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      shopName: true,
      shopPic: true,
      address: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ customers: toPlain(customers) });
}