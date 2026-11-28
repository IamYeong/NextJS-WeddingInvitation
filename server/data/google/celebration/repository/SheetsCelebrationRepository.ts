import type { CelebrationBatch, CelebrationRepository } from "@/server/domain/celebration/celebration";
import type { GoogleSheetsClient } from "@/server/data/google/shared/GoogleSheetsClient";

const HEADER = ["batch_id", "heart_count", "created_at"];
type Client = Pick<GoogleSheetsClient, "getValues" | "updateValues" | "appendValues">;

export class SheetsCelebrationRepository implements CelebrationRepository {
  private readonly sheets: Client;
  constructor(sheets: Client) { this.sheets = sheets; }

  private async read(): Promise<Map<string, number>> {
    // L and P must remain empty so the log stays isolated from its neighbours.
    const rows = await this.sheets.getValues("L:P");
    if (rows.some(row => row[0] || row[4])) throw new Error("좋아요 테이블 양쪽 구분 열이 비어 있지 않습니다.");
    if (!rows.some(row => row.slice(1, 4).some(Boolean))) return new Map();
    if (HEADER.some((header, i) => rows[0]?.[i + 1] !== header)) throw new Error("기존 좋아요 테이블 헤더가 올바르지 않습니다.");
    const batches = new Map<string, number>();
    for (const row of rows.slice(1)) {
      const [id, countText, createdAt] = row.slice(1, 4);
      if (!id || !countText || !createdAt || !/^\d+$/.test(countText)) throw new Error("좋아요 테이블에 빈 행이나 잘못된 데이터가 있습니다.");
      const count = Number(countText);
      if (!Number.isSafeInteger(count) || count < 1 || count > 20 || (batches.has(id) && batches.get(id) !== count)) throw new Error("좋아요 배치 데이터가 올바르지 않습니다.");
      batches.set(id, count);
    }
    return batches;
  }

  async snapshot(pendingIds: string[] = []): Promise<{ total: number; appliedIds: string[] }> {
    const batches = await this.read();
    return { total: [...batches.values()].reduce((sum, count) => sum + count, 0), appliedIds: pendingIds.filter(id => batches.has(id)) };
  }

  async total(): Promise<number> {
    return (await this.snapshot()).total;
  }

  async record(batch: CelebrationBatch): Promise<number> {
    const batches = await this.read();
    const existing = batches.get(batch.id);
    if (existing !== undefined) {
      if (existing !== batch.count) throw new Error("같은 배치에 다른 횟수를 기록할 수 없습니다.");
      return [...batches.values()].reduce((sum, count) => sum + count, 0);
    }
    if (!batches.size) await this.sheets.updateValues("M1:O1", [HEADER], "RAW");
    await this.sheets.appendValues("M1:O", [[batch.id, String(batch.count), new Date().toISOString()]], { inputOption: "RAW", insertDataOption: "OVERWRITE" });
    return this.total();
  }
}
