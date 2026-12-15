export type MediaType = "image" | "video";
export type EditorMedia = { id: string; url: string; alt: string; type: MediaType };
import type { GalleryLayout } from "@/server/domain/invitation/entity/galleryLayout";

export type MediaItem = EditorMedia & { name: string; thumbnailUrl: string | null };
export type EditorSection = { id: string; component: string; media: EditorMedia[]; text?: Record<string, string>; galleryLayout?: GalleryLayout; displayMode?: "handwriting" | "text" | "gallery" | "thumbnail" };
