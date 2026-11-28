import type { Letter } from "./types";
import HandwritingToggle, { type LetterMode } from "./HandwritingToggle";
import styles from "./Letters.module.css";

type Props = { groom: Letter; bride: Letter; mode: LetterMode; onModeChange: (mode: LetterMode) => void };

function FamilyLetter({ title, letter, mode }: { title: string; letter: Letter; mode: LetterMode }) {
  return <article className={styles.letter}>
    <h3>{title}</h3>
    {letter.image && mode === "handwriting"
      ? <img src={letter.image.src} alt={letter.image.alt} loading="lazy" />
      : letter.message && <p className={styles.message}>{letter.message}</p>}
    {letter.sender && <p className={styles.sender}><span>From.</span> {letter.sender}</p>}
  </article>;
}

export default function Letters({ groom, bride, mode, onModeChange }: Props) {
  return <section className={styles.section} aria-labelledby="papillon-letters-title">
    <HandwritingToggle mode={mode} onChange={onModeChange} />
    <h2 id="papillon-letters-title">Letters</h2>
    <FamilyLetter title="GROOM" letter={groom} mode={mode} />
    <FamilyLetter title="BRIDE" letter={bride} mode={mode} />
  </section>;
}
