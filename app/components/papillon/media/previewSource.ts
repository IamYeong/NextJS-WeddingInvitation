/** The picker stores a thumbnail until publication; video previews need the authenticated stream. */
export function videoPreviewSource(media: { id: string; url: string; type: string }): string {
  if (media.type === "video" && /^[a-zA-Z0-9_-]+$/.test(media.id) && media.url === `/api/admin/media/${media.id}/thumbnail`) {
    return `/api/admin/media/${media.id}/video`;
  }
  return media.url;
}
