import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { GoogleAdminIdentityProvider } from "@/server/data/google/admin-auth/repository/GoogleAdminIdentityProvider";
import { deriveAdminSessionKey, signAdminSession, verifyAdminSession } from "@/server/data/local/admin-auth/repository/adminSession";
import { authorizeAdmin } from "@/server/domain/admin-auth/usecase/authorizeAdmin";

const sessionSeconds = 8 * 60 * 60;
function config() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const allowedEmail = process.env.ADMIN_GOOGLE_EMAIL?.trim();
  const origin = process.env.ADMIN_OAUTH_ORIGIN?.trim();
  if (!clientId || !clientSecret || clientSecret.length < 16 || !allowedEmail || !origin) throw new Error("관리자 인증 설정이 필요합니다.");
  const parsed = new URL(origin);
  if (parsed.origin !== origin || (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname)))) throw new Error("관리자 인증 주소가 올바르지 않습니다.");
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
      if (!input.state || !input.expectedState || !equal(input.state, input.expectedState) || !input.code || !input.verifier) return null;
      const identity = await new GoogleAdminIdentityProvider(options).getIdentity(input.code, input.verifier);
      if (!authorizeAdmin(identity, options.allowedEmail)) return null;
      return { value: signAdminSession({ subject: identity.subject, email: identity.email, expiresAt: Date.now() + sessionSeconds * 1000 }, deriveAdminSessionKey(options.clientSecret)), secure: options.secure, maxAge: sessionSeconds };
    },
  };
}
