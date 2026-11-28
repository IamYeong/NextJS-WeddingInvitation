import type { AdminIdentityProvider } from "@/server/domain/admin-auth/repository/AdminIdentityProvider";

export class GoogleAdminIdentityProvider implements AdminIdentityProvider {
  private readonly config: { clientId: string; clientSecret: string; redirectUri: string };
  constructor(config: { clientId: string; clientSecret: string; redirectUri: string }) { this.config = config; }

  async getIdentity(code: string, verifier: string) {
    const body = new URLSearchParams({
      code, code_verifier: verifier, client_id: this.config.clientId,
      client_secret: this.config.clientSecret, redirect_uri: this.config.redirectUri,
      grant_type: "authorization_code",
    });
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body,
      cache: "no-store",
    });
    if (!tokenResponse.ok) throw new Error("Google 인증에 실패했습니다.");
    const token: unknown = await tokenResponse.json();
    if (!token || typeof token !== "object" || !("access_token" in token) ||
        typeof token.access_token !== "string") throw new Error("Google 토큰이 올바르지 않습니다.");
    const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store",
    });
    if (!response.ok) throw new Error("Google 계정을 확인할 수 없습니다.");
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("sub" in data) || typeof data.sub !== "string" || !data.sub) {
      throw new Error("Google 계정 정보가 올바르지 않습니다.");
    }
    return { subject: data.sub, email: "email" in data && typeof data.email === "string" ? data.email : "", emailVerified: "email_verified" in data && data.email_verified === true };
  }
}
