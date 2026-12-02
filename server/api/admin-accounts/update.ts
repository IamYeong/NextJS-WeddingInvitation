import { getAdminAuthService } from "@/server/data/adminComposition";
import { getAdminSession } from "@/server/api/admin-auth/session";
import { getRepositories } from "@/server/data/repositoryStore";
import type { FamilyRole } from "@/server/domain/family-accounts/entity/FamilyAccount";

const roles: FamilyRole[] = ["groom", "groomFather", "groomMother", "bride", "brideFather", "brideMother"];

export async function updateAccount(request: Request) {
  if (!await getAdminSession()) return Response.json({ message: "관리자 로그인이 필요합니다." }, { status: 401 });
  if (!getAdminAuthService().isTrustedOrigin(request.headers.get("origin"))) return Response.json({ message: "요청이 거부되었습니다." }, { status: 403 });
  let role: FamilyRole, previous: string, value: string;
  try {
    const data = await request.json();
    if (!roles.includes(data.role) || typeof data.previous !== "string" || typeof data.value !== "string" || data.previous.length > 200 || data.value.length > 200 || /[\r\n]/.test(data.value)) throw new Error();
    role = data.role; previous = data.previous; value = data.value.trim();
  } catch { return Response.json({ message: "계좌 정보가 올바르지 않습니다." }, { status: 400 }); }
  try {
    await getRepositories().familyAccountRepository.updateAccountNumber(role, previous, value);
    return Response.json({ accountNumber: value }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("계좌 정보가 변경되었습니다.")) return Response.json({ message: error.message }, { status: 409 });
    return Response.json({ message: "계좌 정보를 저장하지 못했습니다." }, { status: 503 });
  }
}
