import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthService } from "@/server/data/adminComposition";
import { ADMIN_SESSION_COOKIE } from "./session";

export async function completeAdminLogin(request: NextRequest) {
  const service = getAdminAuthService();
  let origin: string;
  try { origin = service.origin(); }
  catch {
    const response = NextResponse.redirect(new URL("/admin?auth=config", request.url));
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  const denied = (reason: "expired" | "account" | "provider") => {
    const response = NextResponse.redirect(new URL(`/admin?auth=${reason}`, origin));
    response.cookies.delete("admin_oauth_state");
    response.cookies.delete("admin_oauth_verifier");
    response.cookies.delete(ADMIN_SESSION_COOKIE);
    response.headers.set("Cache-Control", "no-store");
    return response;
  };
  try {
    const session = await service.complete({ code: request.nextUrl.searchParams.get("code") ?? "", state: request.nextUrl.searchParams.get("state") ?? "", expectedState: request.cookies.get("admin_oauth_state")?.value ?? "", verifier: request.cookies.get("admin_oauth_verifier")?.value ?? "" });
    if (!session.ok) return denied(session.reason);
    const response = NextResponse.redirect(new URL("/admin", origin));
    response.cookies.set(ADMIN_SESSION_COOKIE, session.value, { httpOnly: true, secure: session.secure, sameSite: "lax", path: "/", maxAge: session.maxAge });
    response.cookies.delete("admin_oauth_state");
    response.cookies.delete("admin_oauth_verifier");
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch { return denied("provider"); }
}
