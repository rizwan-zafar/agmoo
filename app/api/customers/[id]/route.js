import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { toPublicCustomer } from "@/lib/customer";
import { hasErrors, validateCustomerAdminAction } from "@/lib/validation";

const TRANSITIONS = {
  approve: { from: ["PENDING"], to: "ACTIVE" },
  decline: { from: ["PENDING"], to: "DECLINED" },
  block: { from: ["ACTIVE"], to: "BLOCKED" },
  unblock: { from: ["BLOCKED"], to: "ACTIVE" },
};

export async function PATCH(request, { params }) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!id) {
    return NextResponse.json({ error: "Invalid customer id" }, { status: 400 });
  }

  const data = await request.json();
  const errors = validateCustomerAdminAction(data.action);
  if (hasErrors(errors)) {
    return NextResponse.json({ error: "Validation failed", errors }, { status: 422 });
  }

  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const rule = TRANSITIONS[data.action];
  if (!rule.from.includes(customer.status)) {
    return NextResponse.json(
      { error: `Cannot ${data.action} a customer with status ${customer.status}` },
      { status: 422 }
    );
  }

  const updated = await prisma.customer.update({
    where: { id },
    data: { status: rule.to },
  });

  return NextResponse.json({ customer: toPublicCustomer(updated) });
}