import type { FamilyAccount, FamilyRole } from "@/server/domain/family-accounts/entity/FamilyAccount";
import type { FamilyAccountRepository } from "@/server/domain/family-accounts/repository/FamilyAccountRepository";
import type { GoogleSheetsClient } from "@/server/data/google/shared/GoogleSheetsClient";

// Fixed row positions in admin!B1:C6; blank rows must never shift roles.
const roles: FamilyRole[] = [
  "brideMother", "brideFather", "groomMother", "groomFather", "bride", "groom",
];

export class FamilyAccountRepositoryImpl implements FamilyAccountRepository {
  constructor(private readonly sheetsClient: Pick<GoogleSheetsClient, "getValues">, private readonly detailsClient?: Pick<GoogleSheetsClient, "getValues">) {}

  async list(): Promise<FamilyAccount[]> {
    const rows = await this.sheetsClient.getValues("B1:C6");
    let details: string[][] = [];
    if (this.detailsClient) {
      try {
        const values = await this.detailsClient.getValues("V1:X7");
        if (["role", "bank_name", "phone"].every((value, index) => values[0]?.[index] === value)) details = values.slice(1);
      } catch { /* Existing account data remains available if optional details cannot be read. */ }
    }
    return roles.flatMap((role, index) => {
      const name = rows[index]?.[0]?.trim() ?? "";
      const accountNumber = rows[index]?.[1]?.trim() ?? "";
      const detail = details.find(row => row[0] === role);
      const bankName = detail?.[1]?.trim();
      const phone = detail?.[2]?.trim();
      return name ? [{ role, name, accountNumber, ...(bankName ? { bankName } : {}), ...(phone ? { phone } : {}) }] : [];
    });
  }
}
