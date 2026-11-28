import type { MediaPage } from "../entity/DriveMedia";

export interface MediaLibrary {
  list(pageToken?: string): Promise<MediaPage>;
  thumbnail(id: string): Promise<Response>;
}
