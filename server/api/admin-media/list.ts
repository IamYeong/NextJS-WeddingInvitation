import { getAdminSession } from "@/server/api/admin-auth/session";
import { getMediaLibrary } from "./library";

export async function listMedia(request: Request) {
  if (!await getAdminSession()) return Response.json({ message: "관리자 로그인이 필요합니다." }, { status: 401 });
  try {
    const cursor = new URL(request.url).searchParams.get("cursor") || undefined;
    const result = await getMediaLibrary().list(cursor);
    return Response.json({ items: result.items.map(item => ({ id: item.id, name: item.name, url: item.thumbnailAvailable ? `/api/admin/media/${encodeURIComponent(item.id)}/thumbnail` : "", alt: item.name, type: item.mimeType.startsWith("video/") ? "video" : "image", thumbnailUrl: item.thumbnailAvailable ? `/api/admin/media/${encodeURIComponent(item.id)}/thumbnail` : null })), nextCursor: result.nextPageToken ?? null }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ message: "Drive 사진을 불러오지 못했습니다. 폴더 설정과 공유 권한을 확인해 주세요." }, { status: 503 });
  }
}
