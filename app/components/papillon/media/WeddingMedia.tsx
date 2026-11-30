import type { InvitationMedia } from "./types";
import VisualMedia from "./VisualMedia";
import styles from "./WeddingMedia.module.css";

export default function WeddingMedia({ media }: { media?: InvitationMedia | null }) {
  if (!media) return null;
  const poster = media.poster ?? (media.src === "https://mcard.roarc.kr/videos/samples/wedding-day-bw-1080p.mp4" ? "https://cdn.roarc.kr/static/roarc-card/3b4c0de256dac90ffc5e42b5/1280.webp" : undefined);
  return <section className={styles.media} aria-label="웨딩 미디어"><VisualMedia {...media} poster={poster} /></section>;
}
