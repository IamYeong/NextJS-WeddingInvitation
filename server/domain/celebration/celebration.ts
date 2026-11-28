export type CelebrationBatch = { id: string; count: number };

export interface CelebrationRepository {
  total(): Promise<number>;
  record(batch: CelebrationBatch): Promise<number>;
}

export function parseCelebrationBatch(value: unknown): CelebrationBatch | null {
  if (!value || typeof value !== "object") return null;
  const { id, count } = value as Record<string, unknown>;
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return null;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > 20) return null;
  return { id, count };
}
