import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { toPublicCustomer } from "@/lib/customer";
import { hasErrors, validateCustomerAdminAction } from "@/lib/validation";
import { releaseUploadPaths } from "@/lib/uploadCleanup";

const TRANSITIONS = {
  approve: { from: ["PENDING"], to: "ACTIVE" },
  decline: { from: ["PENDING"], to: "DECLINED" },
  block: { from: ["ACTIVE"], to: "BLOCKED" },
  unblock: { from: ["BLOCKED"], to: "ACTIVE" },
};

/** Counts shown in the admin's delete confirmation. */
export async function GET(request, { params }) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!id) {
    return NextResponse.json({ error: "Invalid customer id" }, { status: 400 });
  }

  const [orders, bills] = await Promise.all([
    prisma.order.count({ where: { customerId: id } }),
    prisma.distributorBill.count({ where: { distributorId: id } }),
  ]);

  return NextResponse.json({ related: { orders, bills } });
}

/**
 * Deletes a customer. With ?related=true their orders and warranty bills go too;
 * otherwise those records are kept and only unlinked from the account.
 */
export async function DELETE(request, { params }) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!id) {
    return NextResponse.json({ error: "Invalid customer id" }, { status: 400 });
  }

  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const deleteRelated = request.nextUrl.searchParams.get("related") === "true";

  await prisma.$transaction(async (tx) => {
    if (deleteRelated) {
      // Order and bill items are removed by the database cascade.
      await tx.order.deleteMany({ where: { customerId: id } });
      await tx.distributorBill.deleteMany({ where: { distributorId: id } });
    } else {
      // Unlink explicitly: if the database still cascades bills (migration not applied),
      // this fails and nothing is deleted.
      await tx.order.updateMany({ where: { customerId: id }, data: { customerId: null } });
      await tx.distributorBill.updateMany({ where: { distributorId: id }, data: { distributorId: null } });
    }
    await tx.emailVerification.deleteMany({ where: { email: customer.email } });
    await tx.customer.delete({ where: { id } });
  });

  // The shop photo path comes from sign-up input, so keep files that anything else uses.
  if (customer.shopPic) {
    const [otherCustomer, blog] = await Promise.all([
      prisma.customer.findFirst({ where: { shopPic: customer.shopPic }, select: { id: true } }),
      prisma.blog.findFirst({ where: { featuredImage: customer.shopPic }, select: { id: true } }),
    ]);
    if (!otherCustomer && !blog) {
      await releaseUploadPaths(prisma, [customer.shopPic]);
    }
  }

  return NextResponse.json({ ok: true });
}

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