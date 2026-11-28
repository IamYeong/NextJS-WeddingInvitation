import type { InvitationMedia } from "../media/types";
import styles from "./PhotoBook.module.css";

export default function PhotoBookPage({ photos, thumbnail, onSelect }: {
  photos: InvitationMedia[];
  thumbnail: boolean;
  onSelect: (index: number) => void;
}) {
  return <div className={thumbnail ? styles.thumbnails : styles.grid}>
    {photos.map((photo, index) => <div className={styles.slot} key={photo.id}>
      <button className={styles.photo} type="button" onClick={() => onSelect(index)} aria-label={`${photo.alt || `사진 ${index + 1}`} 크게 보기`}>
        <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
      </button>
    </div>)}
  </div>;
}
