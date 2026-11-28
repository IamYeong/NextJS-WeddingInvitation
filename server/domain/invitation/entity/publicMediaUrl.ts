export function isPublicMediaUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.username && !url.password && hostname !== "localhost" && !hostname.endsWith(".localhost") && !hostname.endsWith(".local") && hostname !== "127.0.0.1" && hostname !== "[::1]";
  } catch { return false; }
}
