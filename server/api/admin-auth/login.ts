import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminAuthConfig } from "./config";
import { ADMIN_SESSION_COOKIE } from "./session";

export function beginAdminLogin() {
  try {
    const config = getAdminAuthConfig();
    const state = randomBytes(32).toString("base64url");
    const verifier = randomBytes(32).toString("base64url");
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirectUri,
      response_type: "code", scope: "openid email profile", state,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256", prompt: "select_account" }).toString();
    const response = NextResponse.redirect(url);
    const options = { httpOnly: true, secure: config.secure, sameSite: "lax" as const, path: "/", maxAge: 600 };
    response.cookies.set("admin_oauth_state", state, options);
    response.cookies.set("admin_oauth_verifier", verifier, options);
    response.cookies.delete(ADMIN_SESSION_COOKIE);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json({ message: "관리자 인증 설정이 필요합니다." }, { status: 503 });
  }
}
