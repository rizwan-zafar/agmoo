import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  CUSTOMER_SESSION_COOKIE,
  sessionCookieOptions,
  signCustomerToken,
  verifyPassword,
} from "@/lib/auth";
import { toPublicCustomer } from "@/lib/customer";
import { hasErrors, validateCustomerLogin } from "@/lib/validation";

const STATUS_MESSAGES = {
  PENDING: "Your account is awaiting admin approval. Please try again later.",
  DECLINED: "Your distributor application was declined. Contact support if you have questions.",
  BLOCKED: "Your account has been blocked. Contact support for help.",
};

export async function POST(request) {
  try {
    const data = await request.json();
    const errors = validateCustomerLogin(data);
    if (hasErrors(errors)) {
      return NextResponse.json({ error: "Validation failed", errors }, { status: 422 });
    }

    const email = String(data.email).trim().toLowerCase();
    const customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const valid = await verifyPassword(data.password, customer.password);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (customer.status !== "ACTIVE") {
      const message = STATUS_MESSAGES[customer.status] || "You cannot sign in at this time.";
      return NextResponse.json({ error: message, status: customer.status }, { status: 403 });
    }

    const token = signCustomerToken(customer);
    const response = NextResponse.json({ customer: toPublicCustomer(customer) });
    response.cookies.set(CUSTOMER_SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch (error) {
    console.error("Customer login error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}