import "server-only";
import { join } from "node:path";
import type { InvitationRepository } from "@/server/domain/invitation/repository/InvitationRepository";
import type { MediaLibrary } from "@/server/domain/media/repository/MediaLibrary";
import { SqliteInvitationRepository } from "@/server/data/local/invitation/repository/SqliteInvitationRepository";
import { SheetsInvitationRepository } from "@/server/data/google/invitation/repository/SheetsInvitationRepository";
import { GoogleSheetsClient, getGoogleSheetsConfig } from "@/server/data/google/shared/GoogleSheetsClient";
import { GoogleDriveMediaLibrary } from "@/server/data/google/media/repository/GoogleDriveMediaLibrary";

let repository: InvitationRepository | undefined;
export function getInvitationRepository(): InvitationRepository {
  if (repository) return repository;
  const driver = process.env.INVITATION_STORAGE ?? (process.env.VERCEL ? "sheets" : "sqlite");
  if (driver === "sheets") {
    const sheet = process.env.GOOGLE_SHEETS_INVITATION;
    if (!sheet) throw new Error("GOOGLE_SHEETS_INVITATION 설정이 필요합니다.");
    repository = new SheetsInvitationRepository(new GoogleSheetsClient(getGoogleSheetsConfig(sheet)));
  } else if (driver === "sqlite" && !process.env.VERCEL) {
    repository = new SqliteInvitationRepository(process.env.INVITATION_SQLITE_PATH || join(process.cwd(), ".data", "invitation.sqlite"));
  } else throw new Error("지원하지 않거나 영속성을 보장할 수 없는 저장소 설정입니다.");
  return repository;
}
export function getMediaLibrary(): MediaLibrary {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!folderId) throw new Error("GOOGLE_DRIVE_FOLDER_ID 설정이 필요합니다.");
  return new GoogleDriveMediaLibrary(folderId);
}
