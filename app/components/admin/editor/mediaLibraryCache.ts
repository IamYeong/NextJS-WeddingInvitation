import type { MediaItem } from "./types";

export const MEDIA_LIBRARY_CACHE_KEY = "wedding-admin-drive-library-v1";
export type MediaPage = { items: MediaItem[]; nextCursor: string | null };

function validPage(value: unknown): value is MediaPage {
  if (!value || typeof value !== "object") return false;
  const page = value as Partial<MediaPage>;
  return Array.isArray(page.items) && page.items.every(item => item && typeof item.id === "string" && typeof item.name === "string" && typeof item.url === "string" && typeof item.alt === "string" && (item.type === "image" || item.type === "video") && (typeof item.thumbnailUrl === "string" || item.thumbnailUrl === null)) && (typeof page.nextCursor === "string" || page.nextCursor === null);
}

export function readMediaLibraryCache(): MediaPage | null {
  try {
    const raw = sessionStorage.getItem(MEDIA_LIBRARY_CACHE_KEY);
    if (!raw) return null;
    const page: unknown = JSON.parse(raw);
    return validPage(page) ? page : null;
  } catch { return null; }
}

export function writeMediaLibraryCache(page: MediaPage): void {
  try { sessionStorage.setItem(MEDIA_LIBRARY_CACHE_KEY, JSON.stringify(page)); } catch { /* Storage may be disabled or full. */ }
}

export function clearMediaLibraryCache(): void {
  try { sessionStorage.removeItem(MEDIA_LIBRARY_CACHE_KEY); } catch { /* Storage may be disabled. */ }
}

export async function fetchMediaPage(cursor?: string, signal?: AbortSignal): Promise<MediaPage> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  const response = await fetch(`/api/admin/media${query}`, { cache: "no-store", signal });
  if (!response.ok) throw new Error(response.status === 401 ? "관리자 로그인이 필요합니다." : "Drive 사진을 불러오지 못했습니다.");
  const page: unknown = await response.json();
  if (!validPage(page)) throw new Error("사진 목록 응답이 올바르지 않습니다.");
  return page;
}
