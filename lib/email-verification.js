import crypto from "crypto";
import { prisma } from "@/lib/db";

const CODE_TTL_MS = 15 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

function verificationSecret() {
  return process.env.JWT_SECRET || process.env.AUTH_SECRET || "insecure-dev-secret";
}

function hashVerificationCode(code) {
  return crypto.createHmac("sha256", verificationSecret()).update(String(code)).digest("hex");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export async function issueVerificationCode(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return { throttled: false, error: "invalid_email" };

  const existing = await prisma.emailVerification.findUnique({ where: { email: normalized } });
  if (existing && Date.now() - new Date(existing.lastSentAt).getTime() < RESEND_COOLDOWN_MS) {
    return { throttled: true };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashVerificationCode(code);
  const expiresAt = new Date(Date.now() + CODE_TTL_MS);
  const now = new Date();

  await prisma.emailVerification.upsert({
    where: { email: normalized },
    create: {
      email: normalized,
      codeHash,
      expiresAt,
      attempts: 0,
      lastSentAt: now,
    },
    update: {
      codeHash,
      expiresAt,
      attempts: 0,
      lastSentAt: now,
    },
  });

  return { throttled: false, code };
}

export async function checkVerificationCode(email, code) {
  const normalized = normalizeEmail(email);
  const digits = String(code || "").trim();
  if (!normalized || !/^\d{6}$/.test(digits)) {
    return { ok: false, reason: "invalid" };
  }

  const row = await prisma.emailVerification.findUnique({ where: { email: normalized } });
  if (!row) return { ok: false, reason: "invalid" };

  if (row.attempts >= MAX_ATTEMPTS) {
    return { ok: false, reason: "locked" };
  }

  if (new Date(row.expiresAt).getTime() < Date.now()) {
    return { ok: false, reason: "expired" };
  }

  const expected = Buffer.from(row.codeHash, "utf8");
  const actual = Buffer.from(hashVerificationCode(digits), "utf8");
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    await prisma.emailVerification.update({
      where: { email: normalized },
      data: { attempts: { increment: 1 } },
    });
    const updated = await prisma.emailVerification.findUnique({ where: { email: normalized } });
    if (updated && updated.attempts >= MAX_ATTEMPTS) {
      return { ok: false, reason: "locked" };
    }
    return { ok: false, reason: "invalid" };
  }

  await prisma.emailVerification.delete({ where: { email: normalized } });
  return { ok: true };
}