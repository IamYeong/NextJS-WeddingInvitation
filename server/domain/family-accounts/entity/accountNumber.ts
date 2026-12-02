/** Extracts a single account number from legacy values such as "국민은행 123-456-789". */
export function accountNumberForCopy(value: string): string | null {
  const candidates = value.match(/\d(?:[\d\s-]*\d)?/g) ?? [];
  const numbers = candidates.map(candidate => candidate.trim()).filter(candidate => (candidate.match(/\d/g)?.length ?? 0) >= 5);
  return numbers.length === 1 ? numbers[0] : null;
}
