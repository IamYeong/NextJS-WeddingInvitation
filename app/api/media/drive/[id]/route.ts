import { getInvitationRepository } from "@/server/api/invitation/repository";
import { readDriveImage } from "@/server/data/driveImageComposition";
import { isDriveImageSelected } from "@/server/domain/media-publishing/entity/driveImage";

export async function GET(_request: Request, context: RouteContext<"/api/media/drive/[id]">) {
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return new Response(null, { status: 404 });
  try {
    const invitation = await getInvitationRepository().getPublished();
    if (!invitation || !isDriveImageSelected(invitation.sections, id)) return new Response(null, { status: 404 });
    const image = await readDriveImage(id);
    return new Response(Buffer.from(image), { headers: { "Content-Type": "image/webp", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 404 }); }
}
