import { createHmac, timingSafeEqual } from "node:crypto";

export type AdminSession = { subject: string; email?: string; expiresAt: number };

function signature(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function signAdminSession(session: AdminSession, secret: string): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${signature(payload, secret)}`;
}

export function verifyAdminSession(value: string, secret: string, allowedEmail: string, allowedSubject = ""): AdminSession | null {
  if (secret.length < 32 || (!allowedSubject.trim() && !allowedEmail.trim())) return null;
  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const expected = Buffer.from(signature(parts[0], secret));
  const received = Buffer.from(parts[1]);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const data: unknown = JSON.parse(Buffer.from(parts[0], "base64url").toString());
    if (!data || typeof data !== "object" || !("subject" in data) ||
        !("expiresAt" in data) || typeof data.subject !== "string" || !data.subject ||
        typeof data.expiresAt !== "number" || !Number.isFinite(data.expiresAt) || data.expiresAt <= Date.now()) return null;
    if (allowedSubject.trim()) {
      if (data.subject !== allowedSubject.trim()) return null;
      return { subject: data.subject, expiresAt: data.expiresAt };
    }
    if (!("email" in data) || typeof data.email !== "string" || data.email.toLowerCase() !== allowedEmail.trim().toLowerCase()) return null;
    return { subject: data.subject, email: data.email, expiresAt: data.expiresAt };
  } catch { return null; }
}
