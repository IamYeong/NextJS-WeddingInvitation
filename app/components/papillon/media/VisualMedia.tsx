"use client";

import type { CSSProperties } from "react";

type Props = { src: string; alt: string; type?: "image" | "video"; className?: string; style?: CSSProperties; poster?: string; fetchPriority?: "high" | "low" | "auto" };

export default function VisualMedia({ src, alt, type, className, style, poster, fetchPriority }: Props) {
  return type === "video"
    ? <video key={src} src={src} onLoadedData={event => { void event.currentTarget.play().catch(() => {}); }} aria-label={alt} className={className} style={{ ...style, pointerEvents: "none" }} poster={poster} autoPlay muted loop playsInline preload="metadata" />
    : <img src={src} alt={alt} className={className} style={style} loading={fetchPriority === "high" ? "eager" : "lazy"} fetchPriority={fetchPriority} decoding="async" />;
}
