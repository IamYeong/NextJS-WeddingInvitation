export const DEFAULT_WRITING_DURATION_MS = 7200;
export const MIN_WRITING_DURATION_MS = 3000;
export const MAX_WRITING_DURATION_MS = 12000;

export function isValidWritingDuration(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= MIN_WRITING_DURATION_MS && value <= MAX_WRITING_DURATION_MS && value % 100 === 0;
}
