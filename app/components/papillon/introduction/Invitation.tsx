import type { Person, Photo } from "./types";
import styles from "./Invitation.module.css";

type Props = {
  groom: Person;
  bride: Person;
  message: string;
  handwrittenMessage?: Photo;
  date: string;
  venue: string;
  contactHref?: string;
};

function Portrait({ label, person }: { label: string; person: Person }) {
  return <div className={styles.person}>
    <span className={styles.label}>{label}</span>
    {person.photo && <img src={person.photo.src} alt={person.photo.alt} className={styles.portrait} loading="lazy" />}
    <span>{person.name}</span>
  </div>;
}

export default function Invitation({ groom, bride, message, handwrittenMessage, date, venue, contactHref }: Props) {
  return <section className={styles.invitation} aria-labelledby="papillon-invitation-title">
    <h2 id="papillon-invitation-title" className={styles.title}>Invitation</h2>
    {handwrittenMessage
      ? <img className={styles.handwriting} src={handwrittenMessage.src} alt={handwrittenMessage.alt} loading="lazy" />
      : <p className={styles.message}>{message}</p>}
    <div className={styles.portraits}>
      <Portrait label="Groom" person={groom} />
      <Portrait label="Bride" person={bride} />
    </div>
    <div className={styles.family}>
      {[groom, bride].map((person, index) => person.familyDescription &&
        <p key={index}><span>{person.familyDescription}</span> <strong>{person.name}</strong></p>)}
    </div>
    <div className={styles.divider} />
    <p className={styles.details}>{date}<br />{venue}</p>
    {contactHref && <a className={styles.contact} href={contactHref}>축하 연락하기</a>}
  </section>;
}
