"use client";

import { useState } from "react";
import { isPublicMediaUrl } from "@/server/domain/invitation/entity/publicMediaUrl";
import type { EditorMedia, MediaType } from "./types";
import styles from "./admin.module.css";

export default function MediaUrlInput({ accepts, selected, max, onChange, replaceIndex, onCancel }: { accepts: MediaType[]; selected: EditorMedia[]; max: number; onChange: (items: EditorMedia[]) => void; replaceIndex?: number; onCancel?: () => void }) {
  const original = replaceIndex === undefined ? undefined : selected[replaceIndex];
  const [url, setUrl] = useState(original?.url ?? "");
  const [alt, setAlt] = useState(original?.alt ?? "");
  const [type, setType] = useState<MediaType>(original?.type ?? accepts[0]);
  const [error, setError] = useState("");
  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!isPublicMediaUrl(url.trim())) { setError("하객이 열 수 있는 HTTPS 미디어 주소를 입력해 주세요."); return; }
    if (replaceIndex === undefined && max !== 1 && selected.length >= max) { setError("이 섹션의 미디어 개수를 초과했습니다."); return; }
    const item: EditorMedia = { id: `public-url:${crypto.randomUUID()}`, url: url.trim(), alt: alt.trim() || (type === "image" ? "웨딩 사진" : "웨딩 영상"), type };
    if (replaceIndex !== undefined) {
      onChange(replaceIndex === selected.length ? [...selected, item] : selected.map((media, index) => index === replaceIndex ? item : media));
      onCancel?.();
    } else {
      onChange(max === 1 ? [item] : [...selected, item]);
      setUrl(""); setAlt("");
    }
    setError("");
  }
  return <form onSubmit={save} className={styles.urlForm}>
    <label>공개 사진·영상 URL<input type="url" value={url} onChange={event => setUrl(event.target.value)} required placeholder="https://..." /></label>
    <label>설명<input value={alt} onChange={event => setAlt(event.target.value)} /></label>
    {accepts.length > 1 && <label>종류<select value={type} onChange={event => setType(event.target.value as MediaType)}><option value="image">사진</option><option value="video">영상</option></select></label>}
    <p>하객이 로그인 없이 볼 수 있는 직접 연결 주소를 입력해 주세요.</p>
    <button type="submit">{replaceIndex !== undefined ? "URL 적용" : "URL 추가"}</button>{replaceIndex !== undefined && <button type="button" onClick={onCancel}>취소</button>}{error && <p role="alert">{error}</p>}
  </form>;
}
