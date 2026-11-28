import { getAdminSession } from "@/server/api/admin-auth/session";
import { getWeddingCouple, getWeddingFamily } from "@/server/wedding/getWeddingCouple";
import AdminPage from "@/app/components/admin/editor/AdminPage";

export const dynamic = "force-dynamic";

export default async function Admin() {
  if (!await getAdminSession()) return <main style={{ maxWidth: 430, margin: "120px auto", textAlign: "center", padding: 24 }}><h1>청첩장 관리</h1><p>관리자 Google 계정으로 로그인해 주세요.</p><a href="/api/admin/auth/login">Google 로그인</a></main>;
  const [couple, family] = await Promise.all([getWeddingCouple(), getWeddingFamily()]);
  return <AdminPage couple={couple} family={family} />;
}
