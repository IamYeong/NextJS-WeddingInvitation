import "server-only";
import { cookies } from "next/headers";
import { getAdminAuthService } from "@/server/data/adminComposition";

export const ADMIN_SESSION_COOKIE = "admin_session";
export async function getAdminSession() {
  const value = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  return value ? getAdminAuthService().verify(value) : null;
}
