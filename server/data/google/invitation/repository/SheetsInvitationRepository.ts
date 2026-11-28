import type { Invitation, InvitationSection, MediaReference } from "@/server/domain/invitation/entity/Invitation";
import type { InvitationRepository } from "@/server/domain/invitation/repository/InvitationRepository";
import type { GoogleSheetsClient } from "@/server/data/google/shared/GoogleSheetsClient";

const MAX_ROWS = 1000;
const RANGE = `A1:K${MAX_ROWS}`;
const HEADERS = ["section_id", "component", "position", "updated_at", "", "section_id", "media_id", "url", "type", "alt", "position"];
type ValuesClient = Pick<GoogleSheetsClient, "getValues" | "updateValues">;

function position(value: string | undefined): number {
  const number = Number(value);
  if (!value || !Number.isInteger(number) || number < 0) throw new Error("database 시트의 순서가 올바르지 않습니다.");
  return number;
}

export class SheetsInvitationRepository implements InvitationRepository {
  private readonly sheets: ValuesClient;

  constructor(sheets: ValuesClient) { this.sheets = sheets; }

  async getPublished(): Promise<Invitation | null> {
    const rows = await this.sheets.getValues(RANGE);
    if (!rows.some(row => row.some(Boolean))) return null;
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
    if (!sections.size) throw new Error("database 시트에 섹션이 없습니다.");
    return { sections: [...sections.values()].sort((a, b) => a.order - b.order).map(item => item.section), updatedAt: rows[1]?.[3] ?? "" };
  }

  async publish(invitation: Invitation): Promise<void> {
    const existing = await this.sheets.getValues(RANGE);
    if (existing.some(row => row.some(Boolean)) && HEADERS.some((value, index) => (existing[0]?.[index] ?? "") !== value)) {
      throw new Error("기존 database 데이터를 덮어쓰지 않도록 저장을 중단했습니다.");
    }
    if (existing.some(row => row[4])) throw new Error("database 시트의 테이블 구분 열이 비어 있지 않습니다.");
    const media = invitation.sections.flatMap(section => section.media.map((item, index) => [section.id, item.id, item.url, item.type, item.alt, String(index)]));
    if (invitation.sections.length >= MAX_ROWS || media.length >= MAX_ROWS) throw new Error("database 시트의 청첩장 행 수 제한을 초과했습니다.");
    const sections = invitation.sections.map((section, index) => [section.id, section.component, String(index), invitation.updatedAt]);
    const rows = Array.from({ length: MAX_ROWS }, (_, index) => index === 0 ? HEADERS : [...(sections[index - 1] ?? ["", "", "", ""]), "", ...(media[index - 1] ?? ["", "", "", "", "", ""])]);
    await this.sheets.updateValues(RANGE, rows, "RAW");
  }
}
