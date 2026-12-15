export type GalleryLayout = { rows: number; columns: number };
export const DEFAULT_GALLERY_LAYOUT: GalleryLayout = { rows: 3, columns: 2 };
export const MAX_GALLERY_ROWS = 20;
export const MAX_GALLERY_COLUMNS = 4;

export function isValidGalleryLayout(value: unknown): value is GalleryLayout {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const layout = value as Record<string, unknown>;
  return Object.keys(layout).every(key => key === "rows" || key === "columns") &&
    Number.isInteger(layout.rows) && (layout.rows as number) >= 1 && (layout.rows as number) <= MAX_GALLERY_ROWS &&
    Number.isInteger(layout.columns) && (layout.columns as number) >= 1 && (layout.columns as number) <= MAX_GALLERY_COLUMNS;
}
