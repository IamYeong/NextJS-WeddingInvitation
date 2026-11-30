import VisualMedia from "../media/VisualMedia";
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
        <VisualMedia {...photo} />
      </button>
    </div>)}
  </div>;
}
