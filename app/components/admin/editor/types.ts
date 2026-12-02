export type MediaType = "image" | "video";
export type EditorMedia = { id: string; url: string; alt: string; type: MediaType };
export type MediaItem = EditorMedia & { name: string; thumbnailUrl: string };
export type EditorSection = { id: string; component: string; media: EditorMedia[]; text?: Record<string, string>; displayMode?: "handwriting" | "text" | "gallery" | "thumbnail" };
