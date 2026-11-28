import type { MediaLibrary } from "@/server/domain/media/repository/MediaLibrary";
import type { MediaPage } from "@/server/domain/media/entity/DriveMedia";
import { GoogleDriveToken } from "./GoogleDriveToken";

type FileInfo = { id: string; name: string; mimeType: string; thumbnailLink?: string };
export class GoogleDriveMediaLibrary implements MediaLibrary {
  constructor(private readonly folderId: string, private readonly tokens = new GoogleDriveToken()) {
    if (!/^[\w-]+$/.test(folderId)) throw new Error("Google Drive 폴더 ID가 필요합니다.");
  }
  private async get(url: URL): Promise<Response> {
    return fetch(url, { headers: { Authorization: `Bearer ${await this.tokens.get()}` }, cache: "no-store" });
  }
  async list(pageToken?: string): Promise<MediaPage> {
    const url = new URL("https://www.googleapis.com/drive/v3/files");
    url.search = new URLSearchParams({ q: `'${this.folderId}' in parents and trashed = false and (mimeType contains 'image/' or mimeType contains 'video/')`, pageSize: "48", fields: "nextPageToken,files(id,name,mimeType,thumbnailLink)", orderBy: "name", ...(pageToken ? { pageToken } : {}) }).toString();
    const response = await this.get(url);
    if (!response.ok) throw new Error("사진 목록을 불러오지 못했습니다.");
    const data = await response.json() as { files?: FileInfo[]; nextPageToken?: string };
    return { items: (data.files ?? []).map(file => ({ id: file.id, name: file.name, mimeType: file.mimeType, thumbnailAvailable: Boolean(file.thumbnailLink) })), nextPageToken: data.nextPageToken };
  }
  async thumbnail(id: string): Promise<Response> {
    if (!/^[\w-]+$/.test(id)) throw new Error("잘못된 사진 ID입니다.");
    const url = new URL(`https://www.googleapis.com/drive/v3/files/${id}`);
    url.searchParams.set("fields", "parents,thumbnailLink");
    const response = await this.get(url);
    if (!response.ok) throw new Error("사진을 찾을 수 없습니다.");
    const file = await response.json() as { parents?: string[]; thumbnailLink?: string };
    if (!file.parents?.includes(this.folderId) || !file.thumbnailLink) throw new Error("사진을 찾을 수 없습니다.");
    const thumbnail = new URL(file.thumbnailLink);
    if (thumbnail.protocol !== "https:" || !thumbnail.hostname.endsWith(".googleusercontent.com")) throw new Error("잘못된 미리보기 주소입니다.");
    return this.get(thumbnail);
  }
}
