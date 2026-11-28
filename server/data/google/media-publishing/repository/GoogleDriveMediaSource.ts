import type { MediaSourceRepository } from "@/server/domain/media-publishing/repository/MediaSourceRepository";

export class GoogleDriveMediaSource implements MediaSourceRepository {
  constructor(private readonly getAccessToken: () => Promise<string>) {}

  private async request(fileId: string, query: string) {
    const token = await this.getAccessToken();
    if (!token) throw new Error("Google Drive 인증이 필요합니다.");
    const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?${query}`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    if (!response.ok) throw new Error("Google Drive 파일을 읽을 수 없습니다.");
    return response;
  }

  async getMetadata(fileId: string) {
    const response = await this.request(fileId, "fields=id,mimeType,size,parents,trashed&supportsAllDrives=true");
    const value: unknown = await response.json();
    if (!value || typeof value !== "object" || !("id" in value) || !("mimeType" in value) ||
        !("parents" in value) || !("size" in value) || !("trashed" in value) ||
        typeof value.id !== "string" || typeof value.mimeType !== "string" ||
        typeof value.size !== "string" || !/^\d+$/.test(value.size) ||
        !Array.isArray(value.parents) || !value.parents.every((item: unknown) => typeof item === "string") ||
        typeof value.trashed !== "boolean") {
      throw new Error("Google Drive 파일 정보를 확인할 수 없습니다.");
    }
    return { id: value.id, mimeType: value.mimeType, size: Number(value.size),
      parents: value.parents as string[], trashed: value.trashed };
  }

  async download(fileId: string, byteLimit: number) {
    const response = await this.request(fileId, "alt=media&supportsAllDrives=true");
    const declaredLength = Number(response.headers.get("content-length"));
    if (declaredLength > byteLimit || !response.body) throw new Error("원본 이미지가 너무 큽니다.");
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > byteLimit) throw new Error("원본 이미지가 너무 큽니다.");
        chunks.push(value);
      }
    } catch (error) {
      await reader.cancel().catch(() => {});
      throw error;
    } finally { reader.releaseLock(); }
    return Buffer.concat(chunks, size);
  }
}
