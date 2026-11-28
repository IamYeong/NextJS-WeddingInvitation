"use client";

import { useRef, useState } from "react";
import styles from "./BackgroundMusic.module.css";

export default function BackgroundMusic() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  async function toggle() {
    if (!audio.current) return;
    if (!audio.current.paused) { audio.current.pause(); return; }
    try { setError(""); await audio.current.play(); }
    catch { setError("배경음악을 재생하지 못했어요."); }
  }
  return <>
    <audio ref={audio} src="https://cdn.roarc.kr/bgm/roarc/Lucent.mp3" loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setError("배경음악을 재생하지 못했어요.")} />
    <button className={styles.button} type="button" aria-label={playing ? "배경음악 끄기" : "배경음악 켜기"} aria-pressed={playing} onClick={() => void toggle()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M4 10v4h3l4 3V7l-4 3H4Z" />{playing ? <path d="M14 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" /> : <path d="m15 10 4 4m0-4-4 4" />}</svg>
    </button>
    {error && <span className={styles.error} role="status">{error}</span>}
  </>;
}
