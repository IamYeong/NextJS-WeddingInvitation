import type { AdminIdentity } from "../entity/AdminIdentity";

export function authorizeAdmin(identity: AdminIdentity, allowedEmail: string, allowedSubject = ""): boolean {
  if (allowedSubject.trim()) return Boolean(identity.subject && identity.subject === allowedSubject.trim());
  return Boolean(
    identity.subject && identity.emailVerified && allowedEmail.trim() &&
    identity.email.trim().toLowerCase() === allowedEmail.trim().toLowerCase(),
  );
}
