"use client";

import VisualMedia from "../media/VisualMedia";

import { useEffect, useRef } from "react";
import type { Person, Photo } from "./types";
import styles from "./Cover.module.css";

type Props = { groom: Person; bride: Person; photo?: Photo; date: string; venue: string };

export default function Cover({ groom, bride, photo, date, venue }: Props) {
  const envelope = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = envelope.current;
    const section = cover.current;
    if (!node || !section) return;
    const nativeTimeline = CSS.supports("animation-timeline: scroll(root block)") && CSS.supports("animation-range: 0px 1px");
    let start = 0;
    let frame = 0;
    const update = () => {
      frame = 0;
      node.style.transform = `translate3d(0, ${Math.min(window.innerHeight, Math.max(0, window.scrollY - start) * 1.6)}px, 0)`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const measure = () => {
      start = section.getBoundingClientRect().top + window.scrollY;
      const height = window.innerHeight;
      node.style.setProperty("--cover-start", `${start}px`);
      node.style.setProperty("--cover-end", `${start + height / 1.6}px`);
      node.style.setProperty("--cover-distance", `${height}px`);
      if (!nativeTimeline) update();
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(document.body);
    observer?.observe(section);
    if (!nativeTimeline) window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", measure); cancelAnimationFrame(frame); };
  }, []);
  return <section ref={cover} className={styles.cover} aria-label="청첩장 표지">
    <div className={styles.names}>
      <span>{groom.englishName || groom.name}</span>
      <span className={styles.and} aria-label="and" />
      <span>{bride.englishName || bride.name}</span>
    </div>
    {photo && <div className={styles.photoFrame}><VisualMedia className={styles.photo} {...photo} fetchPriority="high" /></div>}
    <div className={styles.details}><p>{date}</p><p>{venue}</p></div>
    <div ref={envelope} className={styles.envelopeViewport} aria-hidden="true"><div className={styles.envelope} /></div>
  </section>;
}
