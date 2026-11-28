"use client";

import { useEffect, useRef, useState } from "react";
import type { InvitationMedia } from "../media/types";
import { burst } from "./confetti";
import styles from "./Celebration.module.css";

const STORAGE_KEY = "wedding-celebration-count";
export default function Celebration({ photo }: { photo?: InvitationMedia | null }) {
  const [hearts, setHearts] = useState(0);
  const [phase, setPhase] = useState<"idle" | "pressed" | "released">("idle");
  const [notice, setNotice] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const cancel = useRef<() => void>(() => {});
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try { setHearts(Math.min(9999, Math.max(0, Number(localStorage.getItem(STORAGE_KEY)) || 0))); } catch { /* Storage can be disabled. */ }
    }, 0);
    return () => { window.clearTimeout(timer); cancel.current(); };
  }, []);
  function celebrate(event: React.MouseEvent<HTMLButtonElement>) {
    const count = Math.min(hearts + 1, 9999);
    setHearts(count);
    try { localStorage.setItem(STORAGE_KEY, String(count)); } catch { /* Keep the visible count for this visit. */ }
    if (canvas.current) { const rect = event.currentTarget.getBoundingClientRect(); cancel.current(); cancel.current = burst(canvas.current, rect.left + rect.width / 2, rect.top + rect.height / 2); }
  }
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setNotice("청첩장 링크를 복사했어요."); }
    } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("공유하지 못했어요. 다시 시도해 주세요."); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(window.location.href); setNotice("청첩장 링크를 복사했어요."); }
    catch { setNotice("링크를 복사하지 못했어요."); }
  }
  return <><section className={styles.closing} aria-labelledby="celebration-title">
    <h2 id="celebration-title">CELEBRATE!</h2>
    {photo?.type === "image" && <div className={styles.photo}><img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" /></div>}
    <button type="button" className={styles.heart} data-phase={phase} onPointerDown={() => setPhase("pressed")} onPointerUp={() => setPhase("released")} onPointerCancel={() => setPhase("idle")} onPointerLeave={() => setPhase("idle")} onClick={celebrate} aria-label="하트 눌러 축하하기">
      <svg aria-hidden="true" viewBox="-1.5 -2 23 21.5"><path d="M10.4412 1.88348C10.276 2.03589 10.1617 2.21371 10.0093 2.36613C9.8569 2.21371 9.74258 2.03589 9.57747 1.88348C3.92539 -3.50187 -3.18733 3.75057 1.55025 9.9742C3.70947 12.8066 7.10072 15.0421 9.99661 17.0616C12.9052 15.0294 16.2838 12.8066 18.443 9.9742C23.1933 3.75057 16.0806 -3.50187 10.4158 1.88348H10.4412Z" /></svg>
      <span aria-live="polite" aria-atomic="true">{hearts}</span>
    </button>
    <p className={styles.help}>하트를 눌러 축하해 주세요</p>
    <canvas ref={canvas} className={styles.confetti} aria-hidden="true" />
  </section>
  <div className={styles.actions}><button type="button" onClick={copy}>링크 복사</button><button type="button" onClick={share}>공유하기</button></div>
  <p className={styles.notice} role="status">{notice}</p></>;
}
