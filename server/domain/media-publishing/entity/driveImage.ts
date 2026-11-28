import type { MediaSource } from "./MediaSource";

export const MAX_DRIVE_IMAGE_BYTES = 40 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateDriveImage(id: string, folderId: string, source: MediaSource): void {
  if (!/^[a-zA-Z0-9_-]+$/.test(id) || source.id !== id || source.trashed || !source.parents.includes(folderId)) throw new Error("선택한 사진을 허용된 Drive 폴더에서 찾지 못했습니다.");
  if (!SUPPORTED_IMAGE_TYPES.has(source.mimeType)) throw new Error("Drive 사진은 JPG, PNG, WebP 형식만 지원합니다.");
  if (!Number.isSafeInteger(source.size) || source.size < 1 || source.size > MAX_DRIVE_IMAGE_BYTES) throw new Error("Drive 사진은 40MB 이하여야 합니다.");
}

export function driveImageUrl(id: string): string { return `/api/media/drive/${id}`; }
export function isDriveImageSelected(sections: { media: { id: string; type: string; url: string }[] }[], id: string): boolean {
  return sections.some(section => section.media.some(media => media.type === "image" && media.id === id && media.url === driveImageUrl(id)));
}
