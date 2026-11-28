import { naverWeddingMapStrings } from "@/app/content/strings";
import NaverWeddingMap from "@/app/components/map/NaverWeddingMap";
import styles from "./Location.module.css";

const { venue } = naverWeddingMapStrings;

export default function Location() {
  return <section className={styles.section} aria-labelledby="papillon-location-title">
    <h2 id="papillon-location-title">Location</h2>
    <p className={styles.venue}>{venue.name} · {venue.floors}</p>
    <p className={styles.address}>{venue.address}</p>
    <NaverWeddingMap mapOnly />
    <div className={styles.directions}>
      <h3>오시는 길</h3>
      <p>{venue.nearby}</p>
      <p>{venue.roadAddress}</p>
      <p>네비게이션: {venue.name}</p>
    </div>
  </section>;
}
