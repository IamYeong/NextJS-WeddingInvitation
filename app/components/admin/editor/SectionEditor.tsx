"use client";

import { useState } from "react";
import { sectionCatalog } from "../../invitation/catalog";
import type { EditorMedia, EditorSection } from "./types";
import MediaPicker from "./MediaPicker";
import MediaUrlInput from "./MediaUrlInput";
import styles from "./admin.module.css";

export default function SectionEditor({ section, onChange, onRemove }: {
  section: EditorSection | undefined;
  onChange: (section: EditorSection) => void;
  onRemove: (id: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const [replacing, setReplacing] = useState<number | null>(null);
  if (!section) return <section className={styles.detail}><p>목록에서 편집할 섹션을 선택해 주세요.</p></section>;
  const definition = sectionCatalog[section.component];
  function update(media: EditorMedia[]) {
    setReplacing(null);
    if (section) onChange({ ...section, media });
  }
  function move(index: number, delta: number) {
    if (!section) return;
    const target = index + delta;
    if (target < 0 || target >= section.media.length) return;
    setReplacing(null);
    const media = [...section.media];
    [media[index], media[target]] = [media[target], media[index]];
    update(media);
  }
  return <section className={styles.detail}>
    <div className={styles.row}><h2>{definition?.title ?? section.component}</h2><button type="button" className={styles.textButton} onClick={() => onRemove(section.id)}>섹션 제외</button></div>
    {(["invitation", "letters"].includes(section.component) || section.component === "photo-book") && <label className={styles.add}>표시 형식
      <select value={section.displayMode ?? (section.component === "photo-book" ? "gallery" : "handwriting")} onChange={event => onChange({ ...section, displayMode: event.target.value as EditorSection["displayMode"] })}>
        {section.component === "photo-book" ? <><option value="gallery">갤러리</option><option value="thumbnail">썸네일</option></> : <><option value="handwriting">손글씨</option><option value="text">텍스트</option></>}
      </select>
    </label>}
    {definition?.maxMedia ? <>
      <p className={styles.hint}>사진과 영상은 전체 미리보기에서 확인한 뒤 적용됩니다. {section.component === "invitation" && "순서: 신랑 사진, 신부 사진, 손글씨 초대글."}{section.component === "letters" && "순서: 신랑 가족 편지, 신부 가족 편지."}</p>
      <div className={styles.chosen}>{section.media.map((item, index) => <div key={item.id}>
        {item.type === "video" ? <span>영상</span> : <img src={item.url} alt={item.alt} loading="lazy" />}
        <div className={styles.mediaControls}><button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`${item.alt || `미디어 ${index + 1}`} 앞쪽으로 이동`}>↑</button>
        <button type="button" onClick={() => move(index, 1)} disabled={index === section.media.length - 1} aria-label={`${item.alt || `미디어 ${index + 1}`} 뒤쪽으로 이동`}>↓</button>
        <button type="button" onClick={() => setReplacing(index)} title="URL 교체" aria-label={`${item.alt || `미디어 ${index + 1}`} URL 교체`}>✎</button>
        <button type="button" onClick={() => { setReplacing(null); update(section.media.filter((_, i) => i !== index)); }} aria-label={`${item.alt || `미디어 ${index + 1}`} 제거`}>×</button></div>
      </div>)}</div>
      {replacing !== null ? <MediaUrlInput key={`replace-${section.id}-${replacing}`} accepts={definition.accept} selected={section.media} max={definition.maxMedia} onChange={update} replaceIndex={replacing} onCancel={() => setReplacing(null)} /> : <MediaUrlInput key={`url-${section.id}`} accepts={definition.accept} selected={section.media} max={definition.maxMedia} onChange={update} />}
      <p className={styles.hint}>Drive 사진은 적용한 뒤 청첩장에 표시됩니다. 영상은 공개 URL을 사용해 주세요.</p>
      <button className={styles.secondary} type="button" onClick={() => setPicking(!picking)}>Drive 사진·영상 찾기</button>
      {picking && <MediaPicker key={section.id} accepts={definition.accept} selected={section.media} max={definition.maxMedia} onChange={update} onClose={() => setPicking(false)} />}
    </> : <p className={styles.hint}>이 섹션은 별도 사진 선택이 필요하지 않습니다.</p>}
  </section>;
}
