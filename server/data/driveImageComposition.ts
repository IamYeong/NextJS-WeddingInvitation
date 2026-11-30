import "server-only";
import { GoogleDriveMediaSource } from "@/server/data/google/media-publishing/repository/GoogleDriveMediaSource";
import { GoogleDriveToken } from "@/server/data/google/media/repository/GoogleDriveToken";
import { SharpImageOptimizer } from "@/server/data/local/media-publishing/repository/SharpImageOptimizer";
import { MAX_DRIVE_IMAGE_BYTES, validateDriveImage, validateDriveVideo } from "@/server/domain/media-publishing/entity/driveImage";

const tokens = new GoogleDriveToken();
const source = new GoogleDriveMediaSource(() => tokens.get());
const optimizer = new SharpImageOptimizer();

export async function checkDriveImage(id: string) {
  const folder = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim();
  if (!folder) throw new Error("Google Drive 폴더 설정을 확인해 주세요.");
  const metadata = await source.getMetadata(id);
  validateDriveImage(id, folder, metadata);
  return metadata;
}

export async function readDriveImage(id: string): Promise<Uint8Array> {
  const metadata = await checkDriveImage(id);
  const bytes = await source.download(id, MAX_DRIVE_IMAGE_BYTES);
  if (bytes.length !== metadata.size) throw new Error("Drive 사진 크기를 확인할 수 없습니다.");
  const optimized = await optimizer.optimizeImage(bytes);
  if (optimized.length > 4 * 1024 * 1024) throw new Error("최적화한 사진이 너무 큽니다.");
  return optimized;
}

export async function checkDriveVideo(id: string) {
  const folder = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim();
  if (!folder) throw new Error("Google Drive 폴더 설정을 확인해 주세요.");
  const metadata = await source.getMetadata(id);
  validateDriveVideo(id, folder, metadata);
  return metadata;
}

export async function streamDriveVideo(id: string, range: string | null) {
  const metadata = await checkDriveVideo(id);
  const token = await tokens.get();
  const match = range?.match(/^bytes=(\d+)-(\d*)$/);
  if (range && !match) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${metadata.size}` } });
  const start = match ? Number(match[1]) : 0;
  const requestedEnd = match?.[2] ? Number(match[2]) : metadata.size - 1;
  if (start >= metadata.size || requestedEnd < start) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${metadata.size}` } });
  const end = Math.min(requestedEnd, metadata.size - 1, start + 3 * 1024 * 1024 - 1);
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`, {
    headers: { Authorization: `Bearer ${token}`, ...(range ? { Range: `bytes=${start}-${end}` } : {}) }, cache: "no-store",
  });
  if (!response.ok || !response.body) throw new Error("Drive 영상을 불러오지 못했습니다.");
  const headers = new Headers({ "Content-Type": metadata.mimeType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" });
  for (const key of ["content-range", "content-length"]) { const value = response.headers.get(key); if (value) headers.set(key, value); }
  return new Response(response.body, { status: response.status, headers });
}
