import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { GoogleAdminIdentityProvider } from "@/server/data/google/admin-auth/repository/GoogleAdminIdentityProvider";
import { signAdminSession } from "@/server/data/local/admin-auth/repository/adminSession";
import { authorizeAdmin } from "@/server/domain/admin-auth/usecase/authorizeAdmin";
import { getAdminAuthConfig } from "./config";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_SECONDS } from "./session";

function matches(a: string, b: string) {
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function completeAdminLogin(request: NextRequest) {
  let config: ReturnType<typeof getAdminAuthConfig>;
  try { config = getAdminAuthConfig(); }
  catch { return NextResponse.json({ message: "관리자 인증 설정이 필요합니다." }, { status: 503 }); }
  const denied = () => {
    const response = NextResponse.redirect(new URL("/admin?auth=denied", config.origin));
    response.cookies.delete("admin_oauth_state");
    response.cookies.delete("admin_oauth_verifier");
    response.cookies.delete(ADMIN_SESSION_COOKIE);
    response.headers.set("Cache-Control", "no-store");
    return response;
  };
  const state = request.nextUrl.searchParams.get("state");
  const code = request.nextUrl.searchParams.get("code");
  const storedState = request.cookies.get("admin_oauth_state")?.value;
  const verifier = request.cookies.get("admin_oauth_verifier")?.value;
  if (!state || !code || !storedState || !verifier || !matches(state, storedState)) return denied();
  try {
    const identity = await new GoogleAdminIdentityProvider(config).getIdentity(code, verifier);
    if (!authorizeAdmin(identity, config.allowedEmail)) return denied();
    const value = signAdminSession({ subject: identity.subject, email: identity.email,
      expiresAt: Date.now() + ADMIN_SESSION_SECONDS * 1000 }, config.sessionSecret);
    const response = NextResponse.redirect(new URL("/admin", config.origin));
    response.cookies.set(ADMIN_SESSION_COOKIE, value, { httpOnly: true, secure: config.secure,
      sameSite: "lax", path: "/", maxAge: ADMIN_SESSION_SECONDS });
    response.cookies.delete("admin_oauth_state");
    response.cookies.delete("admin_oauth_verifier");
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch { return denied(); }
}
