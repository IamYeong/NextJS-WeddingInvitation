import styles from "./HandwritingToggle.module.css";

export type LetterMode = "handwriting" | "text";
export default function HandwritingToggle({ mode, onChange }: { mode: LetterMode; onChange: (mode: LetterMode) => void }) {
  return <div className={styles.toggle} role="group" aria-label="초대글과 가족 편지 형식">
    <button type="button" aria-pressed={mode === "handwriting"} onClick={() => onChange("handwriting")}>손글씨</button>
    <button type="button" aria-pressed={mode === "text"} onClick={() => onChange("text")}>텍스트</button>
  </div>;
}
