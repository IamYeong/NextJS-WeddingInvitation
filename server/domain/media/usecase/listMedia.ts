import type { MediaLibrary } from "../repository/MediaLibrary";

export function createListMedia(library: MediaLibrary) {
  return (pageToken?: string) => library.list(pageToken);
}
