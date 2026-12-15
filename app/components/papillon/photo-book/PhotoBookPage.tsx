import type { CSSProperties } from "react";
import VisualMedia from "../media/VisualMedia";
import type { InvitationMedia } from "../media/types";
import styles from "./PhotoBook.module.css";

export default function PhotoBookPage({ photos, columns, onSelect }: {
  photos: InvitationMedia[];
  columns: number;
  onSelect: (index: number) => void;
}) {
  return <div className={styles.grid} style={{ "--gallery-columns": columns } as CSSProperties}>
    {photos.map((photo, index) => <div className={styles.slot} key={photo.id}>
      <button className={styles.photo} type="button" onClick={() => onSelect(index)} aria-label={`${photo.alt || `사진 ${index + 1}`} 크게 보기`}>
        <VisualMedia {...photo} />
      </button>
    </div>)}
  </div>;
}
