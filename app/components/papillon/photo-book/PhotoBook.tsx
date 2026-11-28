"use client";

import { useEffect, useRef, useState } from "react";
import type { InvitationMedia } from "../media/types";
import PhotoBookPage from "./PhotoBookPage";
import styles from "./PhotoBook.module.css";

const PAGE_SIZE = 6;

export default function PhotoBook({ media = [] }: { media?: InvitationMedia[] }) {
  const photos = media.filter((item) => item.type === "image");
  const pages = Math.ceil(photos.length / PAGE_SIZE);
  const [page, setPage] = useState(0);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const [selected, setSelected] = useState<number | null>(null);
  const [thumbnails, setThumbnails] = useState(false);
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
      <h2 id="photo-book-title">PHOTO BOOK</h2>
      {photos.length > 0 ? <>
        <nav className={styles.navigation} aria-label="사진 페이지">
          <button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0} aria-label="이전 페이지">〈</button>
          {Array.from({ length: pages }, (_, index) => (
            <button type="button" key={index} onClick={() => setPage(index)} aria-current={currentPage === index ? "page" : undefined} aria-label={`사진 ${index + 1}페이지`}>{index + 1}</button>
          ))}
          <button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pages - 1} aria-label="다음 페이지">〉</button>
        </nav>
        <button className={styles.toggle} type="button" onClick={() => setThumbnails(!thumbnails)}>{thumbnails ? "포토북 보기" : "전체 사진 보기"}</button>
        <PhotoBookPage photos={thumbnails ? photos : photos.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)} thumbnail={thumbnails} onSelect={(index) => setSelected(thumbnails ? index : currentPage * PAGE_SIZE + index)} />
      </> : <p className={styles.empty}>사진을 준비하고 있습니다.</p>}
      <dialog ref={dialog} className={styles.dialog} onClose={() => setSelected(null)} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }} onKeyDown={(event) => { if (event.key === "ArrowLeft") changePhoto(-1); if (event.key === "ArrowRight") changePhoto(1); }} aria-label="사진 크게 보기">
        {selectedPhoto && <div className={styles.viewer}>
          <button className={styles.close} type="button" onClick={() => dialog.current?.close()} aria-label="사진 닫기">×</button>
          <img src={selectedPhoto.src} alt={selectedPhoto.alt} />
          <div className={styles.viewerNav}><button type="button" onClick={() => changePhoto(-1)} aria-label="이전 사진">〈</button><span>{selected! + 1} / {photos.length}</span><button type="button" onClick={() => changePhoto(1)} aria-label="다음 사진">〉</button></div>
        </div>}
      </dialog>
    </section>
  );
}
