"use client";

import { useState } from "react";
import { sectionCatalog } from "../../invitation/catalog";
import type { EditorSection } from "./types";
import styles from "./admin.module.css";

export default function SectionList({ sections, current, onSelect, onChange }: {
  sections: EditorSection[];
  current: string | null;
  onSelect: (id: string) => void;
  onChange: (value: EditorSection[]) => void;
}) {
  const [dragging, setDragging] = useState<string | null>(null);
  const used = new Set(sections.map((section) => section.component));
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || from >= sections.length || to >= sections.length || from === to) return;
    const next = [...sections];
    next.splice(to, 0, next.splice(from, 1)[0]);
    onChange(next);
  }
  function add(component: string) {
    if (!component || used.has(component)) return;
    const section = { id: crypto.randomUUID(), component, media: [] };
    onChange([...sections, section]);
    onSelect(section.id);
  }
  return <section className={styles.listPanel} aria-label="청첩장 섹션 목록">
    <div className={styles.row}><h2>섹션 구성</h2><span>{sections.length}개</span></div>
    <p className={styles.hint}>드래그하거나 화살표로 순서를 바꿀 수 있습니다.</p>
    <ol className={styles.sectionList}>{sections.map((section, index) => <li key={section.id} draggable onDragStart={() => setDragging(section.id)} onDragEnd={() => setDragging(null)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); move(sections.findIndex((item) => item.id === dragging), index); setDragging(null); }} className={current === section.id ? styles.active : ""}>
      <span className={styles.handle} aria-hidden="true">⠿</span>
      <button className={styles.sectionButton} type="button" onClick={() => onSelect(section.id)} aria-current={current === section.id ? "true" : undefined}>{sectionCatalog[section.component]?.title ?? section.component}</button>
      <div className={styles.moves}><button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label="위로 이동">↑</button><button type="button" onClick={() => move(index, index + 1)} disabled={index === sections.length - 1} aria-label="아래로 이동">↓</button></div>
    </li>)}</ol>
    <label className={styles.add}>섹션 추가<select defaultValue="" onChange={(event) => { add(event.target.value); event.target.value = ""; }}><option value="">컴포넌트 선택</option>{Object.entries(sectionCatalog).filter(([key]) => !used.has(key)).map(([key, value]) => <option value={key} key={key}>{value.title}</option>)}</select></label>
  </section>;
}
