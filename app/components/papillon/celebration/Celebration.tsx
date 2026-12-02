"use client";

import { useEffect, useState } from "react";
import VisualMedia from "../media/VisualMedia";
import type { InvitationMedia } from "../media/types";
import { burst, resetConfetti } from "./confetti";
import { useCelebrationCount } from "./useCelebrationCount";
import styles from "./Celebration.module.css";

export default function Celebration({ photo, title = "CELEBRATE!", help = "하트를 눌러 축하해 주세요", copyLabel = "링크 복사", shareLabel = "공유하기" }: { photo?: InvitationMedia | null; title?: string; help?: string; copyLabel?: string; shareLabel?: string }) {
  const { count: hearts, increment, offline, initialStatus } = useCelebrationCount();
  const [phase, setPhase] = useState<"idle" | "pressed" | "released">("idle");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    return () => { resetConfetti(); };
  }, []);
  function celebrate(event: React.MouseEvent<HTMLButtonElement>) {
    increment();
    const rect = event.currentTarget.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(window.location.href); setNotice("청첩장 링크를 복사했어요."); }
    catch { setNotice("링크를 복사하지 못했어요."); }
  }
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url }); setNotice(""); }
      catch (error) { if (!(error instanceof Error && error.name === "AbortError")) setNotice("공유하지 못했어요. 링크 복사를 이용해 주세요."); }
      return;
    }
    await copy();
  }
  return <><section className={styles.closing} aria-labelledby="celebration-title" data-initial-status={initialStatus}>
    <h2 id="celebration-title">{title}</h2>
    {photo && <div className={styles.photo}><VisualMedia {...photo} /></div>}
    <button type="button" className={styles.heart} data-phase={phase} onPointerDown={() => setPhase("pressed")} onPointerUp={() => setPhase("released")} onPointerCancel={() => setPhase("idle")} onPointerLeave={() => setPhase("idle")} onClick={celebrate} aria-label="하트 눌러 축하하기">
      <svg aria-hidden="true" viewBox="-1.5 -2 23 21.5"><path d="M10.4412 1.88348C10.276 2.03589 10.1617 2.21371 10.0093 2.36613C9.8569 2.21371 9.74258 2.03589 9.57747 1.88348C3.92539 -3.50187 -3.18733 3.75057 1.55025 9.9742C3.70947 12.8066 7.10072 15.0421 9.99661 17.0616C12.9052 15.0294 16.2838 12.8066 18.443 9.9742C23.1933 3.75057 16.0806 -3.50187 10.4158 1.88348H10.4412Z" /></svg>
      <span aria-live="polite" aria-atomic="true">{hearts}</span>
    </button>
    <p className={styles.help}>{help}</p>
    {offline && <p role="status">축하 횟수를 저장하지 못해 다시 연결되면 전송해요.</p>}
  </section>
  <div className={styles.actions}><button type="button" onClick={copy} aria-label="청첩장 링크 복사"><span className={`${styles.icon} ${styles.linkIcon}`} aria-hidden="true" /><span>{copyLabel}</span></button><button type="button" onClick={share} aria-label="청첩장 공유하기"><span className={styles.icon} aria-hidden="true"><svg className={styles.shareIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg></span><span>{shareLabel}</span></button></div>
  <p className={styles.notice} role="status">{notice}</p></>;
}
