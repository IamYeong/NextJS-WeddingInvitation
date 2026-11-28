import "server-only";
import { GoogleDriveMediaLibrary } from "@/server/data/google/media/repository/GoogleDriveMediaLibrary";

export function getMediaLibrary() {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!folderId) throw new Error("GOOGLE_DRIVE_FOLDER_ID 설정이 필요합니다.");
  return new GoogleDriveMediaLibrary(folderId);
}
