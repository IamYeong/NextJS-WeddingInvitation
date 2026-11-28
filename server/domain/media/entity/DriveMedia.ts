export type DriveMedia = {
  id: string;
  name: string;
  mimeType: string;
  thumbnailAvailable: boolean;
};

export type MediaPage = { items: DriveMedia[]; nextPageToken?: string };
