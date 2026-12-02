"use client";

import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import type { EditorSection } from "./types";
import { isValidSectionText } from "@/server/domain/invitation/entity/sectionText";
import { defaultSections } from "@/app/components/invitation/defaultSections";
import SectionList from "./SectionList";
import SectionEditor from "./SectionEditor";
import styles from "./admin.module.css";

export default function AdminEditor({ Preview }: { Preview: ComponentType<{ sections: EditorSection[] }> }) {
  const [sections, setSections] = useState<EditorSection[] | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/admin/layout", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(response.status === 401 ? "관리자 로그인이 필요합니다." : "구성을 불러오지 못했습니다.");
        const data = await response.json() as { sections: EditorSection[] | null };
        const loaded = data.sections ?? defaultSections;
        if (!Array.isArray(loaded)) throw new Error("구성 응답이 올바르지 않습니다.");
        setSections(loaded);
        setCurrent(loaded[0]?.id ?? null);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "구성을 불러오지 못했습니다.");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function publish() {
    if (!sections) return;
    if (sections.some(section => section.text !== undefined && !isValidSectionText(section.component, section.text))) { setError("문구 또는 달력 날짜를 확인해 주세요. 날짜는 YYYY-MM-DD 형식이어야 합니다."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/layout/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sections }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})) as { message?: string }; throw new Error(data.message || "적용하지 못했습니다. 설정과 연결 상태를 확인해 주세요."); }
      const saved = await response.json() as { sections: EditorSection[] };
      setSections(saved.sections);
      setNotice("청첩장에 적용했습니다. 열려 있는 청첩장은 새로고침해 주세요.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "적용하지 못했습니다."); }
    finally { setSaving(false); }
  }

  const selected = sections?.find((section) => section.id === current);
  return <main className={styles.shell}>
    <header className={styles.header}><div><p>WEDDING INVITATION</p><h1>청첩장 관리</h1></div><form action="/api/admin/auth/logout" method="post"><button type="submit">로그아웃</button></form></header>
    <p className={styles.intro}>섹션을 배치하고 사진을 선택해 두 분만의 청첩장을 완성해 주세요.</p>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {sections && <>
      <div className={styles.editor}>
        <SectionList sections={sections} current={current} onSelect={setCurrent} onChange={setSections} />
        <SectionEditor key={current} section={selected} onChange={(updated) => setSections(sections.map((section) => section.id === updated.id ? updated : section))} onRemove={(id) => { const remaining = sections.filter((section) => section.id !== id); setSections(remaining); setCurrent(remaining[0]?.id ?? null); }} />
      </div>
      {selected && <section className={styles.singlePreview}><h2>섹션 미리보기</h2><div className={styles.previewFrame}><Preview sections={[selected]} /></div></section>}
      <div className={styles.actions}><button type="button" className={styles.secondary} onClick={() => setPreview(!preview)}>{preview ? "전체 미리보기 닫기" : "전체 미리보기"}</button><button type="button" className={styles.primary} disabled={saving} onClick={() => void publish()}>{saving ? "적용 중…" : "적용"}</button></div>
      {preview && <section className={styles.fullPreview}><h2>전체 미리보기</h2><div className={styles.previewFrame}><Preview sections={sections} /></div></section>}
    </>}
  </main>;
}
