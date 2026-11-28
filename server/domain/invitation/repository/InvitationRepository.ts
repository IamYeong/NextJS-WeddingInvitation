import type { Invitation } from "../entity/Invitation";

export interface InvitationRepository {
  getPublished(): Promise<Invitation | null>;
  publish(invitation: Invitation): Promise<void>;
}
