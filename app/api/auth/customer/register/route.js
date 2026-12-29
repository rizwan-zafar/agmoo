import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  CUSTOMER_SESSION_COOKIE,
  hashPassword,
  sessionCookieOptions,
  signCustomerToken,
} from "@/lib/auth";
import { issueVerificationCode } from "@/lib/email-verification";
import { toPublicCustomer } from "@/lib/customer";
import { isMailConfigured, sendVerificationEmail } from "@/lib/mail";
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
    const mailOn = isMailConfigured();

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
        emailVerifiedAt: mailOn ? null : new Date(),
      },
    });

    if (mailOn) {
      const issued = await issueVerificationCode(email);
      if (issued.throttled) {
        await prisma.customer.delete({ where: { id: customer.id } });
        return NextResponse.json(
          { error: "Please wait a minute before requesting another code, then try again." },
          { status: 429 }
        );
      }

      const mailResult = await sendVerificationEmail({
        to: email,
        name: customer.name,
        code: issued.code,
      });
      if (!mailResult.sent) {
        await prisma.customer.delete({ where: { id: customer.id } });
        return NextResponse.json(
          {
            error:
              "We could not send a verification email right now. Please try again in a few minutes.",
          },
          { status: 503 }
        );
      }

      return NextResponse.json({
        needsVerification: true,
        email,
        message: "We sent a 6-digit code to your email. Enter it below to finish signing up.",
      });
    }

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