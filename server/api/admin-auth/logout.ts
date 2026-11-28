import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthService } from "@/server/data/adminComposition";
import { ADMIN_SESSION_COOKIE } from "./session";

export function logoutAdmin(request: NextRequest) {
  const service = getAdminAuthService();
  let origin: string;
  try { origin = service.origin(); }
  catch { return NextResponse.json({ message: "관리자 인증 설정이 필요합니다." }, { status: 503 }); }
  if (!service.isTrustedOrigin(request.headers.get("origin"))) return NextResponse.json({ message: "요청이 거부되었습니다." }, { status: 403 });
  const response = NextResponse.redirect(new URL("/admin", origin), 303);
  response.cookies.delete(ADMIN_SESSION_COOKIE);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
