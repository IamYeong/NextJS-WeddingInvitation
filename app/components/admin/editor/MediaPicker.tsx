"use client";

import { useEffect, useState } from "react";
import type { EditorMedia, MediaItem, MediaType } from "./types";
import { fetchMediaPage, readMediaLibraryCache, writeMediaLibraryCache } from "./mediaLibraryCache";
import styles from "./admin.module.css";


export default function MediaPicker({ accepts, selected, max, onChange, onClose, replaceIndex }: {
  accepts: MediaType[];
  selected: EditorMedia[];
  max: number;
  onChange: (items: EditorMedia[]) => void;
  onClose: () => void;
  replaceIndex?: number;
}) {
  const [cached] = useState(readMediaLibraryCache);
  const [items, setItems] = useState<MediaItem[]>(cached?.items ?? []);
  const [cursor, setCursor] = useState<string | null>(cached?.nextCursor ?? null);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState("");

  async function load(next?: string) {
    setLoading(true);
    setError("");
    try {
      const page = await fetchMediaPage(next);
      const combined = next ? [...items, ...page.items.filter(item => !items.some(existing => existing.id === item.id))] : page.items;
      const result = { items: combined, nextCursor: page.nextCursor };
      setItems(result.items);
      setCursor(result.nextCursor);
      writeMediaLibraryCache(result);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "목록을 불러오지 못했습니다."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    if (cached) return;
    const controller = new AbortController();
    fetchMediaPage(undefined, controller.signal).then(page => {
      if (controller.signal.aborted) return;
      setItems(page.items);
      setCursor(page.nextCursor);
      writeMediaLibraryCache(page);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "목록을 불러오지 못했습니다.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [cached]);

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
    <button type="button" disabled={loading} onClick={() => void load()}>목록 새로고침</button>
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
