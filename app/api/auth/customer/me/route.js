import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSessionFromRequest } from "@/lib/auth";
import { PUBLIC_CUSTOMER_SELECT, toPublicCustomer } from "@/lib/customer";
import { isMailConfigured } from "@/lib/mail";

export async function GET(request) {
  const session = getCustomerSessionFromRequest(request);
  if (!session?.customerId) {
    return NextResponse.json({ customer: null });
  }

  const customer = await prisma.customer.findUnique({
    where: { id: session.customerId },
    select: { ...PUBLIC_CUSTOMER_SELECT, emailVerifiedAt: true },
  });

  if (!customer || customer.status !== "ACTIVE") {
    return NextResponse.json({ customer: null });
  }

  if (isMailConfigured() && !customer.emailVerifiedAt) {
    return NextResponse.json({ customer: null });
  }

  return NextResponse.json({ customer: toPublicCustomer(customer) });
}