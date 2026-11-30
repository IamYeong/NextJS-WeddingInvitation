import { getAdminSession } from "@/server/api/admin-auth/session";
import { streamDriveVideo } from "@/server/data/driveImageComposition";

export async function GET(request: Request, context: RouteContext<"/api/admin/media/[id]/video">) {
  if (!await getAdminSession()) return new Response(null, { status: 401 });
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return new Response(null, { status: 404 });
  try { return await streamDriveVideo(id, request.headers.get("range")); }
  catch { return new Response(null, { status: 404 }); }
}
