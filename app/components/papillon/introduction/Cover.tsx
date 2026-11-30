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
    const update = () => {
      const node = envelope.current;
      if (!node) return;
      const bounds = cover.current?.getBoundingClientRect();
      const distance = Math.max(0, -(bounds?.top ?? 0)) * 1.6;
      node.style.setProperty("--envelope-scroll", `${distance}px`);
      node.style.visibility = distance > window.innerHeight || (bounds && (bounds.top >= window.innerHeight || bounds.bottom <= 0)) ? "hidden" : "visible";
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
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
