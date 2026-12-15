"use client";

import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import type { EditorSection } from "./types";
import { DEFAULT_WRITING_DURATION_MS, MIN_WRITING_DURATION_MS, MAX_WRITING_DURATION_MS, isValidWritingDuration } from "@/server/domain/invitation/entity/LoadingSettings";
import { isValidSectionText } from "@/server/domain/invitation/entity/sectionText";
import { defaultSections } from "@/app/components/invitation/defaultSections";
import { clearMediaLibraryCache } from "./mediaLibraryCache";
import SectionList from "./SectionList";
import SectionEditor from "./SectionEditor";
import styles from "./admin.module.css";

export default function AdminEditor({ Preview }: { Preview: ComponentType<{ sections: EditorSection[] }> }) {
  const [writingDurationMs, setWritingDurationMs] = useState(DEFAULT_WRITING_DURATION_MS);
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
        const data = await response.json() as { sections: EditorSection[] | null; writingDurationMs?: number };
        const loaded = data.sections ?? defaultSections;
        if (!Array.isArray(loaded)) throw new Error("구성 응답이 올바르지 않습니다.");
        setSections(loaded);
        setWritingDurationMs(isValidWritingDuration(data.writingDurationMs) ? data.writingDurationMs! : DEFAULT_WRITING_DURATION_MS);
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
      const response = await fetch("/api/admin/layout/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sections, writingDurationMs }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})) as { message?: string }; throw new Error(data.message || "적용하지 못했습니다. 설정과 연결 상태를 확인해 주세요."); }
      const saved = await response.json() as { sections: EditorSection[] };
      setSections(saved.sections);
      setNotice("청첩장에 적용했습니다. 열려 있는 청첩장은 새로고침해 주세요.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "적용하지 못했습니다."); }
    finally { setSaving(false); }
  }

  const selected = sections?.find((section) => section.id === current);
  return <main className={styles.shell}>
    <header className={styles.header}><div><p>WEDDING INVITATION</p><h1>청첩장 관리</h1></div><form action="/api/admin/auth/logout" method="post" onSubmit={clearMediaLibraryCache}><button type="submit">로그아웃</button></form></header>
    <p className={styles.intro}>섹션을 배치하고 사진을 선택해 두 분만의 청첩장을 완성해 주세요.</p>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {sections && <>
      <section className={styles.loadingSettings} aria-labelledby="loading-settings-title">
        <h2 id="loading-settings-title">로딩 애니메이션</h2>
        <label htmlFor="writing-duration">글씨 쓰는 속도: {(writingDurationMs / 1000).toFixed(1)}초</label>
        <input id="writing-duration" type="range" min={MIN_WRITING_DURATION_MS} max={MAX_WRITING_DURATION_MS} step={100} value={writingDurationMs} onChange={event => setWritingDurationMs(Number(event.target.value))} />
        <p>한 번 쓰는 데 걸리는 시간입니다. 적용 버튼을 누르면 저장됩니다.</p>
      </section>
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
