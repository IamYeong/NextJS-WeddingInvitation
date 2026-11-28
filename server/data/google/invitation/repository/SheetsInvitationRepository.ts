import type { Invitation } from "@/server/domain/invitation/entity/Invitation";
import type { InvitationRepository } from "@/server/domain/invitation/repository/InvitationRepository";
import { GoogleSheetsClient } from "@/server/data/google/shared/GoogleSheetsClient";

export class SheetsInvitationRepository implements InvitationRepository {
  constructor(private readonly sheets: GoogleSheetsClient) {}

  async getPublished(): Promise<Invitation | null> {
    const rows = await this.sheets.getValues("A1");
    return rows[0]?.[0] ? JSON.parse(rows[0][0]) as Invitation : null;
  }

  async publish(invitation: Invitation): Promise<void> {
    await this.sheets.updateValues("A1", [[JSON.stringify(invitation)]]);
  }
}
