import LetterModeToggle from "./LetterModeToggle";
import VisualMedia from "../media/VisualMedia";
import type { Letter, LetterMode } from "./types";
import styles from "./Letters.module.css";

type Props = { title?: string; groomTitle?: string; brideTitle?: string; groom: Letter; bride: Letter; mode: LetterMode; onModeChange: (mode: LetterMode) => void };

function FamilyLetter({ title, letter, mode }: { title: string; letter: Letter; mode: LetterMode }) {
  return <article className={styles.letter}>
    <h3>{title}</h3>
    {letter.image && mode === "handwriting"
      ? <VisualMedia {...letter.image} />
      : letter.message && <p className={styles.message}>{letter.message}</p>}
    {letter.sender && <p className={styles.sender}><span>From.</span> {letter.sender}</p>}
  </article>;
}

export default function Letters({ title = "Letters", groomTitle = "GROOM", brideTitle = "BRIDE", groom, bride, mode, onModeChange }: Props) {
  return <section className={styles.section} aria-labelledby="papillon-letters-title">
    <LetterModeToggle mode={mode} onChange={onModeChange} />
    <h2 id="papillon-letters-title">{title}</h2>
    <FamilyLetter title={groomTitle} letter={groom} mode={mode} />
    <FamilyLetter title={brideTitle} letter={bride} mode={mode} />
  </section>;
}
