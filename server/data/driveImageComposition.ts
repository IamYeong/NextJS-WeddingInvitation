import "server-only";
import { GoogleDriveMediaSource } from "@/server/data/google/media-publishing/repository/GoogleDriveMediaSource";
import { GoogleDriveToken } from "@/server/data/google/media/repository/GoogleDriveToken";
import { SharpImageOptimizer } from "@/server/data/local/media-publishing/repository/SharpImageOptimizer";
import { MAX_DRIVE_IMAGE_BYTES, validateDriveImage } from "@/server/domain/media-publishing/entity/driveImage";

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
