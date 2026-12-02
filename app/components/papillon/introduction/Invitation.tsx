import VisualMedia from "../media/VisualMedia";
import ContactDialog from "./ContactDialog";
import LetterModeToggle from "./LetterModeToggle";
import { useRef } from "react";
import type { Person, Photo, LetterMode } from "./types";
import styles from "./Invitation.module.css";

type Props = {
  title?: string;
  groomLabel?: string;
  brideLabel?: string;
  groom: Person;
  bride: Person;
  message: string;
  handwrittenMessage?: Photo;
  date: string;
  venue: string;
  contactHref?: string;
  contactLabel?: string;
  mode: LetterMode;
  onModeChange: (mode: LetterMode) => void;
};

function Portrait({ label, person }: { label: string; person: Person }) {
  return <div className={styles.person}>
    <span className={styles.label}>{label}</span>
    {person.photo && <VisualMedia {...person.photo} className={styles.portrait} />}
    <span>{Array.from(person.name).join(" ")}</span>
  </div>;
}

export default function Invitation({ title = "Invitation", groomLabel = "Groom", brideLabel = "Bride", groom, bride, message, handwrittenMessage, date, venue, contactHref, contactLabel = "축하 연락하기", mode, onModeChange }: Props) {
  const contactDialog = useRef<HTMLDialogElement>(null);
  return <section className={styles.invitation} aria-labelledby="papillon-invitation-title">
    <LetterModeToggle mode={mode} onChange={onModeChange} />
    <h2 id="papillon-invitation-title" className={styles.title}>{title}</h2>
    {handwrittenMessage && mode === "handwriting"
      ? <VisualMedia {...handwrittenMessage} className={styles.handwriting} />
      : <p className={styles.message}>{message}</p>}
    <div className={styles.portraits}>
      <Portrait label={groomLabel} person={groom} />
      <Portrait label={brideLabel} person={bride} />
    </div>
    <div className={styles.family}>
      {[groom, bride].map((person, index) => person.familyDescription &&
        <p key={index}><span>{person.familyDescription}</span> <strong>{person.name}</strong></p>)}
    </div>
    <div className={styles.divider} />
    <p className={styles.details}>{date}<br />{venue}</p>
    {contactHref ? <a className={styles.contact} href={contactHref}>{contactLabel}</a> : <>
      <button className={styles.contact} type="button" onClick={() => contactDialog.current?.showModal()}>{contactLabel}</button>
      <ContactDialog dialog={contactDialog} />
    </>}
  </section>;
}
