"use client";

import VisualMedia from "../media/VisualMedia";

import { useEffect, useRef } from "react";
import type { Person, Photo } from "./types";
import styles from "./Cover.module.css";
import { useCoverVariant } from "./CoverVariant";

type Props = { groom: Person; bride: Person; photo?: Photo; date: string; venue: string };

export default function Cover({ groom, bride, photo, date, venue }: Props) {
  const variant = useCoverVariant() ?? "v4";
  const envelope = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = envelope.current;
    const section = cover.current;
    if (!node || !section) return;
    const nativeTimeline = (!variant || variant === "v4") && CSS.supports("animation-timeline: scroll(root block)") && CSS.supports("animation-range: 0px 1px");
    const inDocument = variant === "v3" || variant === "v4";
    const visualViewport = variant === "v2" ? window.visualViewport : null;
    let start = 0;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = visualViewport?.height ?? window.innerHeight;
      const progress = Math.max(0, window.scrollY - start);
      const distance = Math.min(height, progress * 1.6);
      const offset = inDocument ? progress + distance : distance + (visualViewport?.offsetTop ?? 0);
      if (!nativeTimeline) node.style.transform = `translate3d(0, ${offset}px, 0)`;
      if (inDocument) node.style.visibility = progress > height / 1.6 + 1 ? "hidden" : "visible";
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const measure = () => {
      start = section.getBoundingClientRect().top + window.scrollY;
      const height = visualViewport?.height ?? window.innerHeight;
      node.style.setProperty("--cover-start", `${start}px`);
      node.style.setProperty("--cover-end", `${start + height / 1.6}px`);
      node.style.setProperty("--cover-distance", `${height}px`);
      node.style.setProperty("--document-distance", `${height * 1.625}px`);
      if (!nativeTimeline || inDocument) update();
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(document.body);
    observer?.observe(section);
    if (!nativeTimeline || inDocument) window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    visualViewport?.addEventListener("resize", measure);
    visualViewport?.addEventListener("scroll", onScroll);
    return () => { observer?.disconnect(); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", measure); visualViewport?.removeEventListener("resize", measure); visualViewport?.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, [variant]);
  return <section ref={cover} className={styles.cover} data-cover-variant={variant === "v3" || variant === "v4" ? variant : undefined} aria-label="청첩장 표지">
    <div className={styles.names}>
      <span>{groom.englishName || groom.name}</span>
      <span className={styles.and} aria-label="and" />
      <span>{bride.englishName || bride.name}</span>
    </div>
    {photo && <div className={styles.photoFrame}><VisualMedia className={styles.photo} {...photo} fetchPriority="high" /></div>}
    <div className={styles.details}><p>{date}</p><p>{venue}</p></div>
    <div ref={envelope} className={styles.envelopeViewport} data-variant={variant ?? undefined} aria-hidden="true"><div className={styles.envelope} /></div>
  </section>;
}
