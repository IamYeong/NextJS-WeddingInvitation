"use client";

import { useEffect, useRef } from "react";
import glyphs from "./handwriting-glyphs.json";
import styles from "./InvitationLoading.module.css";

const CYCLE_MS = 6500;
const DRAW_END = .87;
const FINISH_SPEED = 4;

type Props = { finishing: boolean; onFinished: () => void };

export default function Handwriting({ finishing, onFinished }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const animations = useRef<Animation[]>([]);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const paths = [...(svg.current?.querySelectorAll<SVGPathElement>("[data-ink-length]") ?? [])];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !paths[0]?.animate) {
      paths.forEach(path => { path.style.strokeDashoffset = "0"; });
      return;
    }
    const total = paths.reduce((sum, path) => sum + Number(path.dataset.inkLength), 0);
    let written = 0;
    animations.current = paths.map(path => {
      const begin = written / total * DRAW_END;
      written += Number(path.dataset.inkLength);
      const end = written / total * DRAW_END;
      return path.animate([
        { strokeDashoffset: "1", offset: 0 },
        { strokeDashoffset: "1", offset: begin },
        { strokeDashoffset: "0", offset: end },
        { strokeDashoffset: "0", offset: .95 },
        { strokeDashoffset: "1", offset: 1 },
      ], { duration: CYCLE_MS, iterations: Infinity });
    });
    return () => { animations.current.forEach(animation => animation.cancel()); animations.current = []; };
  }, []);

  useEffect(() => {
    if (!finishing) return;
    const first = animations.current[0];
    if (!first) { onFinished(); return; }
    const elapsed = Number(first.currentTime ?? 0) % CYCLE_MS;
    const remaining = elapsed >= CYCLE_MS * .95
      ? CYCLE_MS - elapsed + CYCLE_MS * DRAW_END
      : Math.max(0, CYCLE_MS * DRAW_END - elapsed);
    if (!remaining) { onFinished(); return; }
    animations.current.forEach(animation => animation.updatePlaybackRate(FINISH_SPEED));
    finishTimer.current = setTimeout(onFinished, remaining / FINISH_SPEED);
    return () => { if (finishTimer.current) clearTimeout(finishTimer.current); };
  }, [finishing, onFinished]);

  return <svg ref={svg} className={styles.handwriting} viewBox="40 360 330 100" role="img" aria-label="Wedding Day">
    <defs>{glyphs.map((glyph, index) => <mask key={index} id={`loading-ink-${index}`} maskUnits="userSpaceOnUse" x="0" y="350" width="418" height="120">
      {glyph.strokes.map((stroke, strokeIndex) => <path key={strokeIndex} className={styles.ink} d={stroke.path} pathLength="1" fill="none" stroke="white" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" data-ink-length={stroke.length} />)}
    </mask>)}</defs>
    {glyphs.map((glyph, index) => <path key={index} d={glyph.outline} fill="#231f20" mask={`url(#loading-ink-${index})`} />)}
  </svg>;
}
