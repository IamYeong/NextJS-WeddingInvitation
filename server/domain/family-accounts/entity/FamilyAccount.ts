export type FamilyRole =
  | "brideMother"
  | "brideFather"
  | "groomMother"
  | "groomFather"
  | "bride"
  | "groom";

export type FamilyAccount = {
  role: FamilyRole;
  name: string;
  accountNumber: string;
  bankName?: string;
  phone?: string;
};

// Correct the documented legacy spelling on display without changing bank or sheet data.
export function correctedFamilyAccountName(role: FamilyRole, name: string): string {
  return role === "groom" && name.trim().endsWith("광영") ? `${name.trim().slice(0, -2)}진영` : name;
}
