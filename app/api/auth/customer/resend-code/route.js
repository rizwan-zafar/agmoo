import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { issueVerificationCode } from "@/lib/email-verification";
import { isMailConfigured, sendVerificationEmail } from "@/lib/mail";

const GENERIC_OK = {
  ok: true,
  message: "If that email needs verification, we sent a new code.",
};

export async function POST(request) {
  try {
    const data = await request.json();
    const email = String(data.email || "").trim().toLowerCase();

    const response = NextResponse.json(GENERIC_OK);

    if (!email || !isMailConfigured()) {
      return response;
    }

    const customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer || customer.emailVerifiedAt) {
      return response;
    }

    const issued = await issueVerificationCode(email);
    if (!issued.throttled && issued.code) {
      await sendVerificationEmail({ to: email, name: customer.name, code: issued.code });
    }

    return response;
  } catch (error) {
    console.error("Resend code error:", error);
    return NextResponse.json(GENERIC_OK);
  }
}