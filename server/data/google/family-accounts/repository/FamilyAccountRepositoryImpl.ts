import type { FamilyAccount, FamilyRole } from "@/server/domain/family-accounts/entity/FamilyAccount";
import type { FamilyAccountRepository } from "@/server/domain/family-accounts/repository/FamilyAccountRepository";
import type { GoogleSheetsClient } from "@/server/data/google/shared/GoogleSheetsClient";

// Fixed row positions in admin!B1:C6; blank rows must never shift roles.
const roles: FamilyRole[] = [
  "brideMother", "brideFather", "groomMother", "groomFather", "bride", "groom",
];

export class FamilyAccountRepositoryImpl implements FamilyAccountRepository {
  private readonly sheetsClient: Pick<GoogleSheetsClient, "getValues" | "updateValues">;
  private readonly detailsClient?: Pick<GoogleSheetsClient, "getValues">;

  constructor(sheetsClient: Pick<GoogleSheetsClient, "getValues" | "updateValues">, detailsClient?: Pick<GoogleSheetsClient, "getValues">) {
    this.sheetsClient = sheetsClient;
    this.detailsClient = detailsClient;
  }

  async updateAccountNumber(role: FamilyRole, previous: string, value: string): Promise<void> {
    const index = roles.indexOf(role);
    if (index < 0) throw new Error("계좌 구분이 올바르지 않습니다.");
    const rows = await this.sheetsClient.getValues("B1:C6");
    if (!rows[index]?.[0]?.trim()) throw new Error("계좌의 예금주를 찾을 수 없습니다.");
    if ((rows[index]?.[1]?.trim() ?? "") !== previous) throw new Error("계좌 정보가 변경되었습니다. 새로고침 후 다시 시도해 주세요.");
    await this.sheetsClient.updateValues(`C${index + 1}`, [[value]], "RAW");
  }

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
