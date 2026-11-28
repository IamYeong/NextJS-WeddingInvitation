import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthConfig } from "./config";
import { ADMIN_SESSION_COOKIE } from "./session";

export function logoutAdmin(request: NextRequest) {
  let origin: string;
  try { origin = getAdminAuthConfig().origin; }
  catch { return NextResponse.json({ message: "관리자 인증 설정이 필요합니다." }, { status: 503 }); }
  if (request.headers.get("origin") !== origin) return NextResponse.json({ message: "요청이 거부되었습니다." }, { status: 403 });
  const response = NextResponse.redirect(new URL("/admin", origin), 303);
  response.cookies.delete(ADMIN_SESSION_COOKIE);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
