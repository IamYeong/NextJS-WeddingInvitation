import { getAdminSession } from "@/server/api/admin-auth/session";
import { getWeddingCouple, getWeddingFamily } from "@/server/wedding/getWeddingCouple";
import AdminPage from "@/app/components/admin/editor/AdminPage";
import { getAdminSetupIssues } from "@/server/data/adminComposition";

export const dynamic = "force-dynamic";

export default async function Admin({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  if (!await getAdminSession()) {
    const { auth } = await searchParams;
    const issues = auth === "config" ? getAdminSetupIssues() : [];
    return <main style={{ maxWidth: 480, margin: "120px auto", textAlign: "center", padding: 24 }}>
      <h1>청첩장 관리</h1>
      {auth === "config" ? <div role="alert"><p>관리자 로그인 설정을 확인해 주세요.</p>
        {issues.length > 0 && <ul style={{ textAlign: "left" }}>{issues.map(issue => <li key={issue}>{issue}</li>)}</ul>}
        <p>Vercel의 Production 환경변수를 저장한 뒤 다시 배포해 주세요.</p></div>
        : auth === "expired" ? <p role="alert">로그인 확인 정보가 만료됐거나 시작한 주소와 돌아온 주소가 다릅니다. 다시 시도해 주세요.</p>
          : auth === "account" ? <p role="alert">선택한 Google 계정이 허용된 관리자 계정과 다르거나 이메일 인증이 완료되지 않았습니다.</p>
            : auth === "provider" ? <p role="alert">Google에서 로그인 정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
        : auth === "denied" ? <p role="alert">로그인하지 못했습니다. 관리자 Google 계정과 OAuth 리디렉션 주소를 확인한 뒤 다시 시도해 주세요.</p>
          : <p>관리자 Google 계정으로 로그인해 주세요.</p>}
      <a href="/api/admin/auth/login">Google 로그인 다시 시도</a>
    </main>;
  }
  const [couple, family] = await Promise.all([getWeddingCouple(), getWeddingFamily()]);
  return <AdminPage couple={couple} family={family} />;
}
