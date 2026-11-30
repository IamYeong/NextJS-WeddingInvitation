"use client";

import { useEffect, useState } from "react";
import type { EditorMedia, MediaItem, MediaType } from "./types";
import styles from "./admin.module.css";

type MediaPage = { items: MediaItem[]; nextCursor: string | null };

export default function MediaPicker({ accepts, selected, max, onChange, onClose, replaceIndex }: {
  accepts: MediaType[];
  selected: EditorMedia[];
  max: number;
  onChange: (items: EditorMedia[]) => void;
  onClose: () => void;
  replaceIndex?: number;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(next?: string) {
    setLoading(true);
    setError("");
    try {
      const query = next ? `?cursor=${encodeURIComponent(next)}` : "";
      const response = await fetch(`/api/admin/media${query}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Drive 사진을 불러오지 못했습니다.");
      const data = await response.json() as MediaPage;
      if (!Array.isArray(data.items)) throw new Error("사진 목록 응답이 올바르지 않습니다.");
      setItems((previous) => next ? [...previous, ...data.items] : data.items);
      setCursor(data.nextCursor ?? null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "목록을 불러오지 못했습니다."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/media", { cache: "no-store", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Drive 사진을 불러오지 못했습니다.");
        return response.json() as Promise<MediaPage>;
      })
      .then((data) => {
        if (!Array.isArray(data.items)) throw new Error("사진 목록 응답이 올바르지 않습니다.");
        setItems(data.items);
        setCursor(data.nextCursor ?? null);
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "목록을 불러오지 못했습니다."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  function toggle(item: MediaItem) {
    if (replaceIndex !== undefined) {
      const replacement = { id: item.id, url: item.url, alt: item.alt, type: item.type };
      if (replaceIndex > selected.length) return;
      onChange(replaceIndex === selected.length ? [...selected, replacement] : selected.map((value, index) => index === replaceIndex ? replacement : value));
      onClose();
      return;
    }
    const exists = selected.some((value) => value.id === item.id);
    if (exists) return;
    if (max === 1) return onChange([{ id: item.id, url: item.url, alt: item.alt, type: item.type }]);
    if (selected.length >= max) return;
    onChange([...selected, { id: item.id, url: item.url, alt: item.alt, type: item.type }]);
  }

  return <div className={styles.picker} role="region" aria-label="Drive 미디어 선택">
    <div className={styles.row}><h3>{replaceIndex === undefined ? "사진과 영상 선택" : "교체할 사진 선택"}</h3><button type="button" onClick={onClose}>닫기</button></div>
    <p>{replaceIndex === undefined ? `선택 ${selected.length} / ${max} · ` : ""}{accepts.includes("video") ? "사진과 영상" : "사진"}</p>
    <div className={styles.mediaGrid}>{items.filter((item) => accepts.includes(item.type)).map((item) => {
      const active = replaceIndex === undefined ? selected.some((value) => value.id === item.id) : selected[replaceIndex]?.id === item.id;
      return <button type="button" className={styles.mediaItem} key={item.id} aria-pressed={active} onClick={() => toggle(item)}>
        {item.thumbnailUrl ? <img src={item.thumbnailUrl} alt="" loading="lazy" /> : <span>미리보기 없음</span>}<span>{item.name}{item.type === "video" ? " ▶" : ""}</span>{active && <b>선택됨</b>}
      </button>;
    })}</div>
    {error && <p role="alert">{error}</p>}
    {loading && <p role="status">불러오는 중입니다.</p>}
    {cursor && <button type="button" disabled={loading} onClick={() => void load(cursor)}>더 보기</button>}
    {!loading && !error && items.length === 0 && <p>표시할 파일이 없습니다.</p>}
  </div>;
}
