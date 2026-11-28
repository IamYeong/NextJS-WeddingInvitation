import "server-only";
import { cookies } from "next/headers";
import { verifyAdminSession } from "@/server/data/local/admin-auth/repository/adminSession";

export const ADMIN_SESSION_COOKIE = "admin_session";
export const ADMIN_SESSION_SECONDS = 8 * 60 * 60;

export async function getAdminSession() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const email = process.env.ADMIN_GOOGLE_EMAIL;
  if (!secret || !email) return null;
  const value = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  return value ? verifyAdminSession(value, secret, email) : null;
}
