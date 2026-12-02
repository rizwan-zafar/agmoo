import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  CUSTOMER_SESSION_COOKIE,
  hashPassword,
  sessionCookieOptions,
  signCustomerToken,
} from "@/lib/auth";
import { toPublicCustomer } from "@/lib/customer";
import { normalizePhone } from "@/lib/utils";
import {
  hasErrors,
  validateCustomerRegisterDistributor,
  validateCustomerRegisterRetail,
} from "@/lib/validation";

export async function POST(request) {
  try {
    const data = await request.json();
    const role = data.role === "DISTRIBUTOR" ? "DISTRIBUTOR" : "RETAIL";
    const errors =
      role === "DISTRIBUTOR"
        ? validateCustomerRegisterDistributor(data)
        : validateCustomerRegisterRetail(data);
    if (hasErrors(errors)) {
      return NextResponse.json({ error: "Validation failed", errors }, { status: 422 });
    }

    const email = String(data.email).trim().toLowerCase();
    const phone = normalizePhone(data.phone);

    const [existingEmail, existingPhone] = await Promise.all([
      prisma.customer.findUnique({ where: { email } }),
      prisma.customer.findUnique({ where: { phone } }),
    ]);
    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }
    if (existingPhone) {
      return NextResponse.json(
        { error: "An account with this phone already exists. Please sign in." },
        { status: 409 }
      );
    }

    const hashed = await hashPassword(data.password);
    const isDistributor = role === "DISTRIBUTOR";

    const customer = await prisma.customer.create({
      data: {
        name: data.name.trim(),
        email,
        shopName: isDistributor ? data.shopName.trim() : "",
        shopPic: isDistributor ? String(data.shopPic).trim() : null,
        address: data.address.trim(),
        phone,
        password: hashed,
        role,
        status: isDistributor ? "PENDING" : "ACTIVE",
      },
    });

    const publicCustomer = toPublicCustomer(customer);

    if (isDistributor) {
      return NextResponse.json({
        customer: publicCustomer,
        pendingApproval: true,
        message: "Your distributor application was submitted. You can sign in after admin approval.",
      });
    }

    const token = signCustomerToken(customer);
    const response = NextResponse.json({ customer: publicCustomer });
    response.cookies.set(CUSTOMER_SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch (error) {
    console.error("Customer register error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}