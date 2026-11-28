import type { InvitationMedia } from "./types";
import styles from "./WeddingMedia.module.css";

export default function WeddingMedia({ media }: { media?: InvitationMedia | null }) {
  if (!media) return null;

  return (
    <section className={styles.media} aria-label="웨딩 미디어">
      {media.type === "video" ? (
        <video src={media.src} poster={media.poster} aria-label={media.alt} controls playsInline preload="metadata" />
      ) : (
        <img src={media.src} alt={media.alt} loading="lazy" decoding="async" />
      )}
    </section>
  );
}
