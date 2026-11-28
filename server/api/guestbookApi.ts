import { createGuestbookUseCases } from "@/server/domain/guestbook/usecase/createGuestbookUseCases";
import type { GuestbookUseCaseDependencies } from "@/server/domain/guestbook/usecase/createGuestbookUseCases";

export function createGuestbookApi(dependencies: GuestbookUseCaseDependencies) {
  return createGuestbookUseCases(dependencies);
}
