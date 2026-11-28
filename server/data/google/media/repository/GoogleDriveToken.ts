import { createSign } from "node:crypto";
import { parseServiceAccountKey, normalizeServiceAccountPrivateKey } from "@/server/data/google/shared/parseServiceAccountKey";

export class GoogleDriveToken {
  private cached?: { value: string; expires: number };
  async get(): Promise<string> {
    if (this.cached && this.cached.expires > Date.now() + 60_000) return this.cached.value;
    const json = process.env.GOOLGE_SERVICE_ACCOUNT_KEY_JSON;
    if (!json) throw new Error("Google Drive 서비스 계정 설정이 필요합니다.");
    const key = parseServiceAccountKey(json);
    if (!key.client_email || !key.private_key) throw new Error("Google 서비스 계정이 올바르지 않습니다.");
    const audience = key.token_uri || "https://oauth2.googleapis.com/token";
    const now = Math.floor(Date.now() / 1000);
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const assertion = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({ iss: key.client_email, scope: "https://www.googleapis.com/auth/drive.readonly", aud: audience, iat: now, exp: now + 3600 })}`;
    const signature = createSign("RSA-SHA256").update(assertion).sign(normalizeServiceAccountPrivateKey(key.private_key)).toString("base64url");
    const response = await fetch(audience, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${assertion}.${signature}` }), cache: "no-store" });
    if (!response.ok) throw new Error("Google Drive 인증에 실패했습니다.");
    const token = await response.json() as { access_token: string; expires_in: number };
    this.cached = { value: token.access_token, expires: Date.now() + token.expires_in * 1000 };
    return token.access_token;
  }
}
