import type { GalleryLayout } from "./galleryLayout";

export type MediaReference = {
  id: string;
  url: string;
  type: "image" | "video";
  alt: string;
};

export type InvitationSection = {
  id: string;
  component: string;
  media: MediaReference[];
  text?: Record<string, string>;
  galleryLayout?: GalleryLayout;
  displayMode?: "handwriting" | "text" | "gallery" | "thumbnail";
};

export type Invitation = {
  sections: InvitationSection[];
  writingDurationMs?: number;
  updatedAt: string;
};

export function isValidDisplayMode(component: string, mode: unknown): boolean {
  if (mode === undefined) return true;
  if (typeof mode !== "string") return false;
  return (["invitation", "letters"].includes(component) && ["handwriting", "text"].includes(mode)) ||
    (component === "photo-book" && ["gallery", "thumbnail"].includes(mode));
}
