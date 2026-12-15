import type { Invitation, InvitationSection, MediaReference } from "@/server/domain/invitation/entity/Invitation";
import { isValidGalleryLayout } from "../../../../domain/invitation/entity/galleryLayout.ts";
import { isValidWritingDuration } from "../../../../domain/invitation/entity/LoadingSettings.ts";
import { isValidSectionText } from "../../../../domain/invitation/entity/sectionText.ts";
import type { InvitationRepository } from "@/server/domain/invitation/repository/InvitationRepository";
import type { GoogleSheetsClient } from "@/server/data/google/shared/GoogleSheetsClient";

const MAX_ROWS = 1000;
const RANGE = `A1:K${MAX_ROWS}`;
const HEADERS = ["section_id", "component", "position", "updated_at", "", "section_id", "media_id", "url", "type", "alt", "position"];
const OPTIONS_RANGE = `P1:T${MAX_ROWS}`;
const OPTIONS_HEADERS = ["section_id", "option", "value"];
const LOADING_ID = "__loading__";
const DURATION_OPTION = "writing_duration_ms";
type ValuesClient = Pick<GoogleSheetsClient, "getValues" | "batchUpdateValues">;

function checkOptionRows(rows: string[][]): void {
  if (rows.some(row => row[0] || row[4])) throw new Error("설정 테이블의 구분 열이 비어 있지 않습니다.");
  const populated = rows.some(row => row.slice(1, 4).some(Boolean));
  if (populated && OPTIONS_HEADERS.some((value, index) => rows[0]?.[index + 1] !== value)) throw new Error("기존 설정 테이블 헤더가 올바르지 않습니다.");
  if (rows.slice(1).some(row => {
    if (!row.slice(1, 4).some(Boolean)) return false;
    if (row[1] === LOADING_ID) return row[2] !== DURATION_OPTION || !/^\d+$/.test(row[3] ?? "") || !isValidWritingDuration(Number(row[3]));
    return !row[1] || !(row[2] === "text" || row[2] === "gallery_layout" ? !!row[3] : row[2] === "display_mode" && ["handwriting", "text", "gallery", "thumbnail"].includes(row[3]));
  })) throw new Error("알 수 없는 설정을 덮어쓰지 않도록 저장을 중단했습니다.");
}

function position(value: string | undefined): number {
  const number = Number(value);
  if (!value || !Number.isInteger(number) || number < 0) throw new Error("database 시트의 순서가 올바르지 않습니다.");
  return number;
}

export class SheetsInvitationRepository implements InvitationRepository {
  private readonly sheets: ValuesClient;

  constructor(sheets: ValuesClient) { this.sheets = sheets; }

  async getPublished(): Promise<Invitation | null> {
    const [rows, options] = await Promise.all([this.sheets.getValues(RANGE), this.sheets.getValues(OPTIONS_RANGE)]);
    checkOptionRows(options);
    if (!rows.some(row => row.some(Boolean))) {
      if (options.some(row => row.slice(1, 4).some(Boolean))) throw new Error("섹션 없이 표시 설정이 존재합니다.");
      return null;
    }
    if (HEADERS.some((value, index) => (rows[0]?.[index] ?? "") !== value)) {
      throw new Error("database 시트의 청첩장 테이블 헤더가 올바르지 않습니다.");
    }
    const sections = new Map<string, { section: InvitationSection; order: number }>();
    const mediaRows: { sectionId: string; media: MediaReference; order: number }[] = [];
    for (const row of rows.slice(1)) {
      if (row[4]) throw new Error("database 시트의 테이블 구분 열이 비어 있지 않습니다.");
      if (row.slice(0, 4).some(Boolean)) {
        const [id, component, order] = row;
        if (!id || !component || sections.has(id)) throw new Error("database 시트의 섹션 데이터가 올바르지 않습니다.");
        sections.set(id, { section: { id, component, media: [] }, order: position(order) });
      }
      if (row.slice(5, 11).some(Boolean)) {
        const [sectionId, id, url, type, alt, order] = row.slice(5);
        if (!sectionId || !id || !url || (type !== "image" && type !== "video") || alt === undefined) throw new Error("database 시트의 미디어 데이터가 올바르지 않습니다.");
        mediaRows.push({ sectionId, media: { id, url, type, alt }, order: position(order) });
      }
    }
    for (const item of mediaRows.sort((a, b) => a.order - b.order)) {
      const section = sections.get(item.sectionId);
      if (!section) throw new Error("database 시트의 미디어가 없는 섹션을 참조합니다.");
      section.section.media.push(item.media);
    }
    const configured = new Set<string>();
    let writingDurationMs: number | undefined;
    for (const row of options.slice(1)) {
      const [id, option, value] = row.slice(1, 4);
      if (!id && !option && !value) continue;
      if (configured.has(`${id}:${option}`)) throw new Error("섹션 설정이 올바르지 않습니다.");
      if (id === LOADING_ID && option === DURATION_OPTION) {
        writingDurationMs = Number(value);
        configured.add(`${id}:${option}`);
        continue;
      }
      const entry = sections.get(id);
      if (!entry) throw new Error("섹션 설정이 올바르지 않습니다.");
      if (option === "display_mode" && (
        (["invitation", "letters"].includes(entry.section.component) && ["handwriting", "text"].includes(value)) ||
        (entry.section.component === "photo-book" && ["gallery", "thumbnail"].includes(value))
      )) {
        entry.section.displayMode = value as InvitationSection["displayMode"];
      } else if (option === "gallery_layout") {
        let layout: unknown;
        try { layout = JSON.parse(value); } catch { throw new Error("갤러리 행과 열 설정이 올바르지 않습니다."); }
        if (entry.section.component !== "photo-book" || !isValidGalleryLayout(layout)) throw new Error("갤러리 행과 열 설정이 올바르지 않습니다.");
        entry.section.galleryLayout = layout;
      } else if (option === "text") {
        let text: unknown;
        try { text = JSON.parse(value); } catch { throw new Error("섹션 문구가 올바르지 않습니다."); }
        if (!isValidSectionText(entry.section.component, text)) throw new Error("섹션 문구가 올바르지 않습니다.");
        entry.section.text = text;
      } else throw new Error("섹션 설정이 올바르지 않습니다.");
      configured.add(`${id}:${option}`);
    }
    if (!sections.size) throw new Error("database 시트에 섹션이 없습니다.");
    return { sections: [...sections.values()].sort((a, b) => a.order - b.order).map(item => item.section), ...(writingDurationMs === undefined ? {} : { writingDurationMs }), updatedAt: rows[1]?.[3] ?? "" };
  }

  async publish(invitation: Invitation): Promise<void> {
    const [existing, options] = await Promise.all([this.sheets.getValues(RANGE), this.sheets.getValues(OPTIONS_RANGE)]);
    if (existing.some(row => row.some(Boolean)) && HEADERS.some((value, index) => (existing[0]?.[index] ?? "") !== value)) {
      throw new Error("기존 database 데이터를 덮어쓰지 않도록 저장을 중단했습니다.");
    }
    if (existing.some(row => row[4])) throw new Error("database 시트의 테이블 구분 열이 비어 있지 않습니다.");
    checkOptionRows(options);
    if (invitation.writingDurationMs !== undefined && !isValidWritingDuration(invitation.writingDurationMs)) throw new Error("로딩 속도가 올바르지 않습니다.");
    if (invitation.sections.some(section => section.id === LOADING_ID)) throw new Error("예약된 섹션 ID입니다.");
    if (invitation.sections.some(section => section.galleryLayout !== undefined && (section.component !== "photo-book" || !isValidGalleryLayout(section.galleryLayout)))) throw new Error("갤러리 행과 열 설정이 올바르지 않습니다.");
    if (invitation.sections.some(section => section.text !== undefined && !isValidSectionText(section.component, section.text))) throw new Error("섹션 문구가 올바르지 않습니다.");
    const media = invitation.sections.flatMap(section => section.media.map((item, index) => [section.id, item.id, item.url, item.type, item.alt, String(index)]));
    if (invitation.sections.length >= MAX_ROWS || media.length >= MAX_ROWS) throw new Error("database 시트의 청첩장 행 수 제한을 초과했습니다.");
    const sections = invitation.sections.map((section, index) => [section.id, section.component, String(index), invitation.updatedAt]);
    const rows = Array.from({ length: MAX_ROWS }, (_, index) => index === 0 ? HEADERS : [...(sections[index - 1] ?? ["", "", "", ""]), "", ...(media[index - 1] ?? ["", "", "", "", "", ""])]);
    const settings = invitation.sections.flatMap(section => [
      ...(section.displayMode ? [[section.id, "display_mode", section.displayMode]] : []),
      ...(section.galleryLayout ? [[section.id, "gallery_layout", JSON.stringify(section.galleryLayout)]] : []),
      ...(section.text && Object.keys(section.text).length ? [[section.id, "text", JSON.stringify(section.text)]] : []),
    ]);
    if (invitation.writingDurationMs !== undefined) settings.push([LOADING_ID, DURATION_OPTION, String(invitation.writingDurationMs)]);
    if (settings.length >= MAX_ROWS) throw new Error("섹션 표시 설정 행 수 제한을 초과했습니다.");
    const optionRows = Array.from({ length: MAX_ROWS }, (_, index) => index === 0 ? OPTIONS_HEADERS : (settings[index - 1] ?? ["", "", ""]));
    await this.sheets.batchUpdateValues([{ range: RANGE, values: rows }, { range: `Q1:S${MAX_ROWS}`, values: optionRows }]);
  }
}
