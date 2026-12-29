import { prisma } from "@/lib/db";
import { getCustomerSessionFromRequest } from "@/lib/auth";
import { isMailConfigured } from "@/lib/mail";

export async function requireActiveDistributorFromRequest(request) {
  const session = getCustomerSessionFromRequest(request);
  if (!session?.customerId) {
    return { error: "Sign in as a distributor to continue.", status: 401 };
  }

  const customer = await prisma.customer.findUnique({
    where: { id: session.customerId },
    select: {
      id: true,
      name: true,
      email: true,
      shopName: true,
      address: true,
      phone: true,
      role: true,
      status: true,
      emailVerifiedAt: true,
    },
  });

  if (!customer) {
    return { error: "Sign in as a distributor to continue.", status: 401 };
  }
  if (customer.role !== "DISTRIBUTOR") {
    return { error: "Only distributor accounts can use this feature.", status: 403 };
  }
  if (customer.status !== "ACTIVE") {
    return { error: "Your distributor account cannot generate bills yet.", status: 403 };
  }

  if (isMailConfigured() && !customer.emailVerifiedAt) {
    return { error: "Verify your email before using distributor tools.", status: 403 };
  }

  return { customer };
}