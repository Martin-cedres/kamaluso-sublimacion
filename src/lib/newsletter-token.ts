import crypto from "crypto";

function getNewsletterSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.REVALIDATION_SECRET ||
    process.env.RESEND_API_KEY ||
    "kamaluso-newsletter-secret"
  );
}

export function normalizeNewsletterEmail(email: string): string {
  return String(email || "").trim().toLowerCase();
}

export function createUnsubscribeToken(email: string): string {
  const normalized = normalizeNewsletterEmail(email);
  return crypto
    .createHmac("sha256", getNewsletterSecret())
    .update(`unsubscribe:${normalized}`)
    .digest("hex")
    .slice(0, 32);
}

export function verifyUnsubscribeToken(email: string, token: string): boolean {
  if (!email || !token) return false;
  const expected = createUnsubscribeToken(email);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(token).trim(), "utf8");
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
