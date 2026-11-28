export function getAdminAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const allowedEmail = process.env.ADMIN_GOOGLE_EMAIL?.trim();
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  const origin = process.env.ADMIN_OAUTH_ORIGIN?.trim();
  if (!clientId || !clientSecret || !allowedEmail || !sessionSecret || sessionSecret.length < 32 || !origin) {
    throw new Error("관리자 인증 설정이 필요합니다.");
  }
  const parsed = new URL(origin);
  if (parsed.origin !== origin || (parsed.protocol !== "https:" &&
      !(parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname)))) {
    throw new Error("관리자 인증 주소가 올바르지 않습니다.");
  }
  return { clientId, clientSecret, allowedEmail, sessionSecret, origin,
    redirectUri: `${origin}/api/admin/auth/callback`, secure: parsed.protocol === "https:" };
}
