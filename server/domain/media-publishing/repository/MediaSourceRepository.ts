import type { MediaSource } from "../entity/MediaSource";

export interface MediaSourceRepository {
  getMetadata(fileId: string): Promise<MediaSource>;
  download(fileId: string, byteLimit: number): Promise<Uint8Array>;
}
