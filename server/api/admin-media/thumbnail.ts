import { getAdminSession } from "@/server/api/admin-auth/session";
import { getMediaLibrary } from "./library";

export async function getThumbnail(id: string) {
  if (!await getAdminSession()) return new Response(null, { status: 401 });
  try {
    const response = await getMediaLibrary().thumbnail(id);
    if (!response.ok || !response.body) return new Response(null, { status: 404 });
    return new Response(response.body, { headers: { "Content-Type": response.headers.get("Content-Type") || "image/jpeg", "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 404 }); }
}
