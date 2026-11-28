import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";

export type AdminSession = { subject: string; email: string; expiresAt: number };

export function deriveAdminSessionKey(clientSecret: string): string {
  if (clientSecret.trim().length < 16) throw new Error("Google 클라이언트 보안 비밀번호 설정을 확인해주세요.");
  return Buffer.from(hkdfSync("sha256", clientSecret, "wedding-invitation", "admin-session-v1", 32)).toString("hex");
}

function signature(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function signAdminSession(session: AdminSession, secret: string): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${signature(payload, secret)}`;
}

export function verifyAdminSession(value: string, secret: string, allowedEmail: string): AdminSession | null {
  if (secret.length < 32 || !allowedEmail.trim()) return null;
  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const expected = Buffer.from(signature(parts[0], secret));
  const received = Buffer.from(parts[1]);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const data: unknown = JSON.parse(Buffer.from(parts[0], "base64url").toString());
    if (!data || typeof data !== "object" || !("subject" in data) || !("email" in data) ||
        !("expiresAt" in data) || typeof data.subject !== "string" || !data.subject ||
        typeof data.email !== "string" || data.email.toLowerCase() !== allowedEmail.trim().toLowerCase() ||
        typeof data.expiresAt !== "number" || !Number.isFinite(data.expiresAt) || data.expiresAt <= Date.now()) return null;
    return { subject: data.subject, email: data.email, expiresAt: data.expiresAt };
  } catch { return null; }
}
