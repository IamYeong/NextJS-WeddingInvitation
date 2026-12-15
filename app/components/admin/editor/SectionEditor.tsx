"use client";

import { useState } from "react";
import { DEFAULT_GALLERY_LAYOUT, MAX_GALLERY_ROWS, MAX_GALLERY_COLUMNS } from "@/server/domain/invitation/entity/galleryLayout";
import { sectionText, sectionTextFields } from "@/server/domain/invitation/entity/sectionText";
import { sectionCatalog } from "../../invitation/catalog";
import type { EditorMedia, EditorSection } from "./types";
import { videoPreviewSource } from "@/app/components/papillon/media/previewSource";
import AccountEditor from "./AccountEditor";
import MediaPicker from "./MediaPicker";
import MediaUrlInput from "./MediaUrlInput";
import styles from "./admin.module.css";

const slotNames: Record<string, string[]> = {
  cover: ["표지 사진"], invitation: ["신랑 사진", "신부 사진", "손글씨 초대글"],
  letters: ["신랑 가족 편지", "신부 가족 편지"], media: ["웨딩 사진 또는 영상"], celebration: ["마지막 사진"],
};

export default function SectionEditor({ section, onChange, onRemove }: {
  section: EditorSection | undefined;
  onChange: (section: EditorSection) => void;
  onRemove: (id: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const [replacing, setReplacing] = useState<number | null>(null);
  if (!section) return <section className={styles.detail}><p>목록에서 편집할 섹션을 선택해 주세요.</p></section>;
  const definition = sectionCatalog[section.component];
  const names = slotNames[section.component];
  const items = names ? Array.from({ length: names.length }, (_, index) => section.media[index]) : section.media;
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
    {section.component === "photo-book" && section.displayMode !== "thumbnail" && <fieldset className={styles.textFields}>
      <legend>갤러리 페이지 배치</legend>
      <label className={styles.textField}>행 수<select aria-label="갤러리 행 수" value={section.galleryLayout?.rows ?? DEFAULT_GALLERY_LAYOUT.rows} onChange={event => onChange({ ...section, galleryLayout: { ...(section.galleryLayout ?? DEFAULT_GALLERY_LAYOUT), rows: Number(event.target.value) } })}>{Array.from({ length: MAX_GALLERY_ROWS }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}행</option>)}</select></label>
      <label className={styles.textField}>열 수<select aria-label="갤러리 열 수" value={section.galleryLayout?.columns ?? DEFAULT_GALLERY_LAYOUT.columns} onChange={event => onChange({ ...section, galleryLayout: { ...(section.galleryLayout ?? DEFAULT_GALLERY_LAYOUT), columns: Number(event.target.value) } })}>{Array.from({ length: MAX_GALLERY_COLUMNS }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}열</option>)}</select></label>
      <p className={styles.hint}>한 페이지에 최대 {(section.galleryLayout?.rows ?? DEFAULT_GALLERY_LAYOUT.rows) * (section.galleryLayout?.columns ?? DEFAULT_GALLERY_LAYOUT.columns)}장의 사진과 영상이 표시됩니다.</p>
    </fieldset>}
    {(sectionTextFields[section.component]?.length ?? 0) > 0 && <fieldset className={styles.textFields}>
      <legend>섹션 문구</legend>
      {sectionTextFields[section.component].map(field => <label key={field.key} className={styles.textField}>{field.label}
        {field.multiline
          ? <textarea aria-label={field.label} rows={4} value={sectionText(section.component, section.text, field.key)} maxLength={4000} onChange={event => onChange({ ...section, text: { ...section.text, [field.key]: event.target.value } })} />
          : <input aria-label={field.label} value={sectionText(section.component, section.text, field.key)} maxLength={4000} onChange={event => onChange({ ...section, text: { ...section.text, [field.key]: event.target.value } })} />}
      </label>)}
      {section.component === "invitation" && <p className={styles.hint}>이 이름은 초대글과 달력에 표시됩니다. 계좌 예금주 정보는 변경하지 않습니다.</p>}
      {section.component === "calendar" && <p className={styles.hint}>달력 날짜는 YYYY-MM-DD 형식입니다. 표지와 초대글의 날짜 문구는 각 섹션에서 따로 수정해 주세요.</p>}
      {section.component === "location" && <p className={styles.hint}>예식장 이름·주소는 표시와 주소 복사에 적용됩니다. 지도 좌표와 길찾기 위치는 바뀌지 않으므로 장소를 변경할 때는 별도 설정이 필요합니다.</p>}
    </fieldset>}
    {section.component === "accounts" && <AccountEditor />}
    {definition?.maxMedia ? <>
      <p className={styles.hint}>사진을 누르면 해당 사진을 바꿀 수 있습니다. 선택 후 적용을 눌러 주세요.</p>
      <div className={styles.chosen}>{items.map((item, index) => {
        const label = names?.[index] ?? item?.alt ?? `사진 ${index + 1}`;
        return <div className={styles.chosenSlot} key={`${item?.id ?? "empty"}-${index}`}>
          <button className={styles.chosenImage} type="button" disabled={index > section.media.length} onClick={() => { setReplacing(index); setPicking(true); }} aria-label={`${label} ${item ? "교체" : "선택"}`}>
            {item?.type === "video" ? <video key={item.id} src={videoPreviewSource(item)} onLoadedData={event => { void event.currentTarget.play().catch(() => {}); }} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" /> : item ? <img src={item.url} alt="" loading="lazy" /> : <span>사진 선택</span>}
          </button>
          <span className={styles.slotLabel}>{label}</span>
          {!names && <div className={styles.mediaControls}><button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`${label} 앞쪽으로 이동`}>↑</button>
            <button type="button" onClick={() => move(index, 1)} disabled={index === section.media.length - 1} aria-label={`${label} 뒤쪽으로 이동`}>↓</button></div>}
        </div>;
      })}</div>
      {names && section.media.length < names.length - 1 && <p className={styles.hint}>비어 있는 자리는 앞에서부터 선택해 주세요.</p>}
      {replacing !== null && <MediaUrlInput key={`replace-${section.id}-${replacing}`} accepts={definition.accept} selected={section.media} max={definition.maxMedia} onChange={update} replaceIndex={replacing} onCancel={() => { setReplacing(null); setPicking(false); }} />}
      {!names && replacing === null && <MediaUrlInput key={`url-${section.id}`} accepts={definition.accept} selected={section.media} max={definition.maxMedia} onChange={update} />}
      <p className={styles.hint}>Drive 사진과 영상은 적용한 뒤 청첩장에 표시됩니다. 영상은 음소거 상태로 자동 반복됩니다.</p>
      {!names && replacing === null && <button className={styles.secondary} type="button" onClick={() => setPicking(!picking)}>Drive 사진·영상 추가</button>}
      {picking && <MediaPicker key={`${section.id}-${replacing ?? "add"}`} accepts={definition.accept} selected={section.media} max={definition.maxMedia} onChange={update} replaceIndex={replacing ?? undefined} onClose={() => { setPicking(false); setReplacing(null); }} />}
    </> : <p className={styles.hint}>이 섹션은 별도 사진 선택이 필요하지 않습니다.</p>}
  </section>;
}
