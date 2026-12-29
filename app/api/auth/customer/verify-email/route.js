import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  CUSTOMER_SESSION_COOKIE,
  sessionCookieOptions,
  signCustomerToken,
} from "@/lib/auth";
import { checkVerificationCode } from "@/lib/email-verification";
import { toPublicCustomer } from "@/lib/customer";

export async function POST(request) {
  try {
    const data = await request.json();
    const email = String(data.email || "").trim().toLowerCase();
    const code = String(data.code || "").trim();

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: "Enter the 6-digit code from your email." }, { status: 422 });
    }

    const result = await checkVerificationCode(email, code);
    if (!result.ok) {
      const messages = {
        expired: "That code has expired. Request a new one.",
        locked: "Too many wrong attempts. Request a new code.",
        invalid: "That code is incorrect. Try again.",
      };
      return NextResponse.json(
        { error: messages[result.reason] || "Invalid code" },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (customer.emailVerifiedAt) {
      if (customer.status === "PENDING") {
        return NextResponse.json({
          pendingApproval: true,
          message: "Your email is verified. Your distributor application is awaiting admin approval.",
        });
      }
      if (customer.status === "ACTIVE") {
        const token = signCustomerToken(customer);
        const response = NextResponse.json({ customer: toPublicCustomer(customer) });
        response.cookies.set(CUSTOMER_SESSION_COOKIE, token, sessionCookieOptions);
        return response;
      }
    }

    const updated = await prisma.customer.update({
      where: { id: customer.id },
      data: { emailVerifiedAt: new Date() },
    });

    if (updated.status === "PENDING") {
      return NextResponse.json({
        pendingApproval: true,
        message:
          "Email verified. Your distributor application was submitted — you can sign in after admin approval.",
      });
    }

    if (updated.status !== "ACTIVE") {
      return NextResponse.json({ error: "You cannot sign in at this time." }, { status: 403 });
    }

    const token = signCustomerToken(updated);
    const response = NextResponse.json({ customer: toPublicCustomer(updated) });
    response.cookies.set(CUSTOMER_SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch (error) {
    console.error("Verify email error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}