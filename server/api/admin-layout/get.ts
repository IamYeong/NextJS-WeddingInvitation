import { getAdminSession } from "@/server/api/admin-auth/session";
import { DEFAULT_WRITING_DURATION_MS } from "@/server/domain/invitation/entity/LoadingSettings";
import { getInvitationRepository } from "@/server/api/invitation/repository";

export async function getLayout() {
  if (!await getAdminSession()) return Response.json({ message: "관리자 로그인이 필요합니다." }, { status: 401 });
  try {
    const invitation = await getInvitationRepository().getPublished();
    return Response.json({ sections: invitation?.sections ?? null, writingDurationMs: invitation?.writingDurationMs ?? DEFAULT_WRITING_DURATION_MS }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ message: "청첩장 설정을 불러오지 못했습니다." }, { status: 503 });
  }
}
