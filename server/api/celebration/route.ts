import { getCelebrationRepository } from "@/server/data/celebrationComposition";
import { parseCelebrationBatch } from "@/server/domain/celebration/celebration";

const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  const pendingIds = new URL(request.url).searchParams.getAll("pending").slice(0, 100).filter(id => /^[0-9a-f-]{36}$/i.test(id));
  try { return Response.json(await getCelebrationRepository().snapshot(pendingIds), { headers }); }
  catch { return Response.json({ message: "축하 횟수를 불러오지 못했습니다." }, { status: 503, headers }); }
}
export async function POST(request: Request) {
  let batch;
  try { batch = parseCelebrationBatch(await request.json()); } catch { batch = null; }
  if (!batch) return Response.json({ message: "축하 횟수가 올바르지 않습니다." }, { status: 400, headers });
  try { return Response.json({ total: await getCelebrationRepository().record(batch) }, { headers }); }
  catch { return Response.json({ message: "축하 횟수를 저장하지 못했습니다." }, { status: 503, headers }); }
}
