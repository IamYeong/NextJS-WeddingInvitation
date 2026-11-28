import type { AdminIdentity } from "../entity/AdminIdentity";

export interface AdminIdentityProvider {
  getIdentity(code: string, verifier: string): Promise<AdminIdentity>;
}
