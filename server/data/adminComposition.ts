import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { GoogleAdminIdentityProvider } from "@/server/data/google/admin-auth/repository/GoogleAdminIdentityProvider";
import { signAdminSession, verifyAdminSession } from "@/server/data/local/admin-auth/repository/adminSession";
import { authorizeAdmin } from "@/server/domain/admin-auth/usecase/authorizeAdmin";

const sessionSeconds = 8 * 60 * 60;
function config() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const allowedEmail = process.env.ADMIN_GOOGLE_EMAIL?.trim();
  const allowedSubject = process.env.ADMIN_GOOGLE_SUB?.trim();
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  const origin = process.env.ADMIN_OAUTH_ORIGIN?.trim();
  if (!clientId || !clientSecret || (!allowedEmail && !allowedSubject) || !sessionSecret || sessionSecret.length < 32 || !origin) throw new Error("관리자 인증 설정이 필요합니다.");
  const parsed = new URL(origin);
  if (parsed.origin !== origin || (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname)))) throw new Error("관리자 인증 주소가 올바르지 않습니다.");
  return { clientId, clientSecret, allowedEmail: allowedEmail ?? "", allowedSubject: allowedSubject ?? "", sessionSecret, origin, redirectUri: `${origin}/api/admin/auth/callback`, secure: parsed.protocol === "https:" };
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
      const secret = process.env.ADMIN_SESSION_SECRET;
      const email = process.env.ADMIN_GOOGLE_EMAIL;
      const subject = process.env.ADMIN_GOOGLE_SUB;
      return secret && (email || subject) ? verifyAdminSession(value, secret, email ?? "", subject ?? "") : null;
    },
    begin() {
      const options = config();
      const state = randomBytes(32).toString("base64url");
      const verifier = randomBytes(32).toString("base64url");
      const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      url.search = new URLSearchParams({ client_id: options.clientId, redirect_uri: options.redirectUri, response_type: "code", scope: options.allowedSubject ? "openid" : "openid email", state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", prompt: "select_account" }).toString();
      return { url, state, verifier, secure: options.secure };
    },
    async complete(input: { code: string; state: string; expectedState: string; verifier: string }) {
      const options = config();
      if (!input.state || !input.expectedState || !equal(input.state, input.expectedState) || !input.code || !input.verifier) return null;
      const identity = await new GoogleAdminIdentityProvider(options).getIdentity(input.code, input.verifier);
      if (!authorizeAdmin(identity, options.allowedEmail, options.allowedSubject)) return null;
      const session = { subject: identity.subject, ...(options.allowedSubject ? {} : { email: identity.email }), expiresAt: Date.now() + sessionSeconds * 1000 };
      return { value: signAdminSession(session, options.sessionSecret), secure: options.secure, maxAge: sessionSeconds };
    },
  };
}
