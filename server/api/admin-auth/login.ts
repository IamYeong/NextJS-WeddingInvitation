import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthService } from "@/server/data/adminComposition";
import { ADMIN_SESSION_COOKIE } from "./session";

export function beginAdminLogin(request: NextRequest) {
  try {
    const { url, state, verifier, secure } = getAdminAuthService().begin();
    const response = NextResponse.redirect(url);
    const options = { httpOnly: true, secure, sameSite: "lax" as const, path: "/", maxAge: 600 };
    response.cookies.set("admin_oauth_state", state, options);
    response.cookies.set("admin_oauth_verifier", verifier, options);
    response.cookies.delete(ADMIN_SESSION_COOKIE);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    const response = NextResponse.redirect(new URL("/admin?auth=config", request.url));
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
}
