import VisualMedia from "../media/VisualMedia";
import type { Letter, LetterMode } from "./types";
import styles from "./Letters.module.css";

type Props = { groom: Letter; bride: Letter; mode: LetterMode };

function FamilyLetter({ title, letter, mode }: { title: string; letter: Letter; mode: LetterMode }) {
  return <article className={styles.letter}>
    <h3>{title}</h3>
    {letter.image && mode === "handwriting"
      ? <VisualMedia {...letter.image} />
      : letter.message && <p className={styles.message}>{letter.message}</p>}
    {letter.sender && <p className={styles.sender}><span>From.</span> {letter.sender}</p>}
  </article>;
}

export default function Letters({ groom, bride, mode }: Props) {
  return <section className={styles.section} aria-labelledby="papillon-letters-title">
    <h2 id="papillon-letters-title">Letters</h2>
    <FamilyLetter title="GROOM" letter={groom} mode={mode} />
    <FamilyLetter title="BRIDE" letter={bride} mode={mode} />
  </section>;
}
