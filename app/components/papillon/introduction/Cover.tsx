import type { Person, Photo } from "./types";
import styles from "./Cover.module.css";

type Props = {
  groom: Person;
  bride: Person;
  photo?: Photo;
  date: string;
  venue: string;
};

export default function Cover({ groom, bride, photo, date, venue }: Props) {
  return (
    <section className={styles.cover} aria-label="청첩장 표지">
      <div className={styles.names}>
        <span>{groom.englishName || groom.name}</span>
        <span className={styles.and}>&amp;</span>
        <span>{bride.englishName || bride.name}</span>
      </div>
      {photo && <img className={styles.photo} src={photo.src} alt={photo.alt} fetchPriority="high" />}
      <div className={styles.details}>
        <p>{date}</p>
        <p>{venue}</p>
      </div>
    </section>
  );
}
