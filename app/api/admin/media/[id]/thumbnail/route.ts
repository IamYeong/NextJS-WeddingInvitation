import { getThumbnail } from "@/server/api/admin-media/thumbnail";
export async function GET(_request: Request, context: RouteContext<"/api/admin/media/[id]/thumbnail">) {
  const { id } = await context.params;
  return getThumbnail(id);
}
