"use client";

import { useState } from "react";
import type { InvitationMedia } from "../media/types";
import styles from "./Celebration.module.css";

export default function Celebration({ photo }: { photo?: InvitationMedia | null }) {
  const [hearts, setHearts] = useState(0);
  const [notice, setNotice] = useState("");

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setNotice("청첩장 링크를 복사했어요.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("공유하지 못했어요. 다시 시도해 주세요.");
    }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(window.location.href); setNotice("청첩장 링크를 복사했어요."); }
    catch { setNotice("링크를 복사하지 못했어요."); }
  }

  return <section className={styles.closing} aria-labelledby="celebration-title">
    <h2 id="celebration-title">Thank you for celebrating with us</h2>
    {photo?.type === "image" && <div className={styles.photo}>
      <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
    </div>}
    <button key={hearts} type="button" className={styles.heart} onClick={() => setHearts(hearts + 1)} aria-label="하트 눌러 축하하기">♥</button>
    <p className={styles.help}>하트를 눌러 축하해 주세요</p>
    <div className={styles.actions}><button type="button" onClick={copy}>링크 복사</button><button type="button" onClick={share}>공유하기</button></div>
    <p className={styles.notice} role="status">{notice}</p>
  </section>;
}
