import type { InvitationMedia } from "./types";
import styles from "./WeddingMedia.module.css";

export default function WeddingMedia({ media }: { media?: InvitationMedia | null }) {
  if (!media) return null;

  return (
    <section className={styles.media} aria-label="웨딩 미디어">
      {media.type === "video" ? (
        <video src={media.src} poster={media.poster ?? (media.src === "https://mcard.roarc.kr/videos/samples/wedding-day-bw-1080p.mp4" ? "https://cdn.roarc.kr/static/roarc-card/3b4c0de256dac90ffc5e42b5/1280.webp" : undefined)} aria-label={media.alt} autoPlay muted loop controls playsInline preload="metadata" />
      ) : (
        <img src={media.src} alt={media.alt} loading="lazy" decoding="async" />
      )}
    </section>
  );
}
