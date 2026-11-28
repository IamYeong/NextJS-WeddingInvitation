import type { Letter } from "./types";
import styles from "./Letters.module.css";

type Props = { groom: Letter; bride: Letter };

function FamilyLetter({ title, letter }: { title: string; letter: Letter }) {
  return <article className={styles.letter}>
    <h3>{title}</h3>
    {letter.image
      ? <img src={letter.image.src} alt={letter.image.alt} loading="lazy" />
      : letter.message && <p className={styles.message}>{letter.message}</p>}
    {letter.sender && <p className={styles.sender}><span>From.</span> {letter.sender}</p>}
  </article>;
}

export default function Letters({ groom, bride }: Props) {
  return <section className={styles.section} aria-labelledby="papillon-letters-title">
    <h2 id="papillon-letters-title">Letters</h2>
    <FamilyLetter title="GROOM" letter={groom} />
    <FamilyLetter title="BRIDE" letter={bride} />
  </section>;
}
