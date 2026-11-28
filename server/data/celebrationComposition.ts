import "server-only";
import { GoogleSheetsClient, getGoogleSheetsConfig } from "@/server/data/google/shared/GoogleSheetsClient";
import { SheetsCelebrationRepository } from "@/server/data/google/celebration/repository/SheetsCelebrationRepository";

let repository: SheetsCelebrationRepository | undefined;
export function getCelebrationRepository() {
  return repository ??= new SheetsCelebrationRepository(new GoogleSheetsClient(getGoogleSheetsConfig("database")));
}
