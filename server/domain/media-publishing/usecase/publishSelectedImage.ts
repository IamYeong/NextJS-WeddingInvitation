import type { MediaSourceRepository } from "../repository/MediaSourceRepository";
import type { MediaOptimizer } from "../repository/MediaOptimizer";
import type { PublicMediaRepository } from "../repository/PublicMediaRepository";

const MAX_IMAGE_BYTES = 40 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function createPublishSelectedImage(deps: {
  source: MediaSourceRepository;
  optimizer: MediaOptimizer;
  publicMedia: PublicMediaRepository;
  allowedFolderId: string;
}) {
  return async (fileId: string) => {
    if (!fileId || !/^[a-zA-Z0-9_-]+$/.test(fileId) || !deps.allowedFolderId) {
      throw new Error("사진 또는 허용 폴더가 올바르지 않습니다.");
    }
    const source = await deps.source.getMetadata(fileId);
    if (source.id !== fileId || source.trashed || !source.parents.includes(deps.allowedFolderId)) {
      throw new Error("허용된 폴더의 파일이 아닙니다.");
    }
    if (source.mimeType.startsWith("video/")) throw new Error("동영상 게시는 아직 지원하지 않습니다.");
    if (!IMAGE_TYPES.has(source.mimeType)) throw new Error("지원하지 않는 이미지 형식입니다.");
    if (!Number.isSafeInteger(source.size) || source.size < 1 || source.size > MAX_IMAGE_BYTES) {
      throw new Error("이미지 크기가 허용 범위를 벗어났습니다.");
    }
    const original = await deps.source.download(fileId, MAX_IMAGE_BYTES);
    if (original.byteLength !== source.size) throw new Error("원본 이미지 크기를 확인할 수 없습니다.");
    const optimized = await deps.optimizer.optimizeImage(original);
    return deps.publicMedia.publishImage(optimized);
  };
}
