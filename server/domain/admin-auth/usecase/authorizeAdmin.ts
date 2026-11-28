import type { AdminIdentity } from "../entity/AdminIdentity";

export function authorizeAdmin(identity: AdminIdentity, allowedEmail: string): boolean {
  return Boolean(
    identity.subject && identity.emailVerified && allowedEmail.trim() &&
    identity.email.trim().toLowerCase() === allowedEmail.trim().toLowerCase(),
  );
}
