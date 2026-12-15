"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_GALLERY_LAYOUT, isValidGalleryLayout, type GalleryLayout } from "@/server/domain/invitation/entity/galleryLayout";
import type { InvitationMedia } from "../media/types";
import VisualMedia from "../media/VisualMedia";
import PhotoBookPage from "./PhotoBookPage";
import styles from "./PhotoBook.module.css";

export default function PhotoBook({ media = [], galleryLayout, displayMode = "gallery", title = "PHOTO BOOK", empty = "사진을 준비하고 있습니다." }: { media?: InvitationMedia[]; galleryLayout?: GalleryLayout; displayMode?: "gallery" | "thumbnail"; title?: string; empty?: string }) {
  const photos = media;
  const layout = isValidGalleryLayout(galleryLayout) ? galleryLayout : DEFAULT_GALLERY_LAYOUT;
  const pageSize = layout.rows * layout.columns;
  const pages = Math.ceil(photos.length / pageSize);
  const [page, setPage] = useState(0);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const visiblePages = Array.from(new Set([0, pages - 1, ...Array.from({ length: 5 }, (_, index) => currentPage + index - 2)]))
    .filter(index => index >= 0 && index < pages).sort((a, b) => a - b);
  const [selected, setSelected] = useState<number | null>(null);
  const thumbnails = displayMode === "thumbnail";
  const [mainIndex, setMainIndex] = useState(0);
  const pointerStart = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const currentPhoto = Math.min(mainIndex, Math.max(0, photos.length - 1));
  const dialog = useRef<HTMLDialogElement>(null);
  const selectedPhoto = selected === null ? null : photos[selected];

  useEffect(() => {
    if (selectedPhoto && dialog.current && !dialog.current.open) dialog.current.showModal();
    if (!selectedPhoto && dialog.current?.open) dialog.current.close();
  }, [selectedPhoto]);

  function changePhoto(delta: number) {
    if (selected !== null && photos.length) setSelected((selected + delta + photos.length) % photos.length);
  }

  return (
    <section className={styles.book} aria-labelledby="photo-book-title">
      <h2 id="photo-book-title">{title}</h2>
      {photos.length > 0 ? <>
        {thumbnails ? <>
          <div className={styles.mainPhoto} onPointerDown={event => { pointerStart.current = event.clientX; suppressClick.current = false; }} onPointerUp={event => {
            if (pointerStart.current === null) return;
            const distance = event.clientX - pointerStart.current; pointerStart.current = null;
            if (Math.abs(distance) > 40) { suppressClick.current = true; setMainIndex(index => Math.max(0, Math.min(photos.length - 1, index + (distance < 0 ? 1 : -1)))); }
          }} onPointerCancel={() => { pointerStart.current = null; }}>
            <button type="button" aria-label="사진 크게 보기" onClick={() => { if (!suppressClick.current) setSelected(currentPhoto); }}><VisualMedia {...photos[currentPhoto]} /></button>
          </div>
          <div className={styles.strip} aria-label="사진 선택">{photos.map((photo, index) => <button type="button" key={photo.id} aria-label={`사진 ${index + 1} 선택`} aria-pressed={index === currentPhoto} onClick={() => setMainIndex(index)}><VisualMedia {...photo} alt="" /></button>)}</div>
        </> : <>
          <nav className={styles.navigation} aria-label="사진 페이지">
            <button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0} aria-label="이전 페이지">〈</button>
            {visiblePages.map((index, position) => <span key={index}>
              {position > 0 && index - visiblePages[position - 1] > 1 && <span aria-hidden="true">…</span>}
              <button type="button" onClick={() => setPage(index)} aria-current={currentPage === index ? "page" : undefined} aria-label={`사진 ${index + 1}페이지`}>{index + 1}</button>
            </span>)}
            <button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pages - 1} aria-label="다음 페이지">〉</button>
          </nav>
          <PhotoBookPage photos={photos.slice(currentPage * pageSize, (currentPage + 1) * pageSize)} columns={layout.columns} onSelect={(index) => setSelected(currentPage * pageSize + index)} />
        </>}
      </> : <p className={styles.empty}>{empty}</p>}
      <dialog ref={dialog} className={styles.dialog} onClose={() => setSelected(null)} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }} onKeyDown={(event) => { if (event.key === "ArrowLeft") changePhoto(-1); if (event.key === "ArrowRight") changePhoto(1); }} aria-label="사진 크게 보기">
        {selectedPhoto && <div className={styles.viewer}>
          <button className={styles.close} type="button" onClick={() => dialog.current?.close()} aria-label="사진 닫기">×</button>
          <VisualMedia {...selectedPhoto} />
          <div className={styles.viewerNav}><button type="button" onClick={() => changePhoto(-1)} aria-label="이전 사진">〈</button><span>{selected! + 1} / {photos.length}</span><button type="button" onClick={() => changePhoto(1)} aria-label="다음 사진">〉</button></div>
        </div>}
      </dialog>
    </section>
  );
}
