import type { FamilyAccount, FamilyRole } from "../entity/FamilyAccount";

export interface FamilyAccountRepository {
  list(): Promise<FamilyAccount[]>;
  updateAccountNumber(role: FamilyRole, previous: string, value: string): Promise<void>;
}
