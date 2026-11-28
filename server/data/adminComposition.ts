import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { GoogleAdminIdentityProvider } from "@/server/data/google/admin-auth/repository/GoogleAdminIdentityProvider";
import { deriveAdminSessionKey, signAdminSession, verifyAdminSession } from "@/server/data/local/admin-auth/repository/adminSession";
import { authorizeAdmin } from "@/server/domain/admin-auth/usecase/authorizeAdmin";

const sessionSeconds = 8 * 60 * 60;
function adminOrigin(value: string): string {
  const parsed = new URL(value);
  if (![parsed.origin, `${parsed.origin}/`].includes(value) || (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname)))) throw new Error();
  return parsed.origin;
}
function resolvedAdminOrigin(): string | null {
  if (process.env.VERCEL_ENV === "production") {
    const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    if (domain) try { return adminOrigin(`https://${domain}`); } catch { /* Report a configuration problem. */ }
    return null;
  }
  const explicit = process.env.ADMIN_OAUTH_ORIGIN?.trim();
  if (explicit) try { return adminOrigin(explicit); } catch { /* Report a configuration problem. */ }
  return null;
}
export function getAdminSetupIssues(): string[] {
  const issues: string[] = [];
  if (!process.env.GOOGLE_CLIENT_ID?.trim()) issues.push("GOOGLE_CLIENT_ID가 설정되지 않았습니다.");
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientSecret || clientSecret.length < 16) issues.push("GOOGLE_CLIENT_SECRET이 없거나 너무 짧습니다.");
  if (!process.env.ADMIN_GOOGLE_EMAIL?.trim()) issues.push("ADMIN_GOOGLE_EMAIL이 설정되지 않았습니다.");
  if (!resolvedAdminOrigin()) issues.push("관리자 로그인 주소 설정을 확인해 주세요.");
  return issues;
}
function config() {
  if (getAdminSetupIssues().length) throw new Error("관리자 인증 설정이 필요합니다.");
  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!.trim();
  const allowedEmail = process.env.ADMIN_GOOGLE_EMAIL!.trim();
  const origin = resolvedAdminOrigin()!;
  const parsed = new URL(origin);
  return { clientId, clientSecret, allowedEmail, origin, redirectUri: `${origin}/api/admin/auth/callback`, secure: parsed.protocol === "https:" };
}
function equal(left: string, right: string) {
  const a = Buffer.from(left), b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function getAdminAuthService() {
  return {
    origin() { return config().origin; },
    isTrustedOrigin(origin: string | null) { try { return Boolean(origin && origin === config().origin); } catch { return false; } },
    verify(value: string) {
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
      const email = process.env.ADMIN_GOOGLE_EMAIL;
      return clientSecret && clientSecret.length >= 16 && email ? verifyAdminSession(value, deriveAdminSessionKey(clientSecret), email) : null;
    },
    begin() {
      const options = config();
      const state = randomBytes(32).toString("base64url");
      const verifier = randomBytes(32).toString("base64url");
      const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      url.search = new URLSearchParams({ client_id: options.clientId, redirect_uri: options.redirectUri, response_type: "code", scope: "openid email profile", state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", prompt: "select_account" }).toString();
      return { url, state, verifier, secure: options.secure };
    },
    async complete(input: { code: string; state: string; expectedState: string; verifier: string }) {
      const options = config();
      if (!input.state || !input.expectedState || !equal(input.state, input.expectedState) || !input.code || !input.verifier) return { ok: false as const, reason: "expired" as const };
      const identity = await new GoogleAdminIdentityProvider(options).getIdentity(input.code, input.verifier);
      if (!authorizeAdmin(identity, options.allowedEmail)) return { ok: false as const, reason: "account" as const };
      return { ok: true as const, value: signAdminSession({ subject: identity.subject, email: identity.email, expiresAt: Date.now() + sessionSeconds * 1000 }, deriveAdminSessionKey(options.clientSecret)), secure: options.secure, maxAge: sessionSeconds };
    },
  };
}
