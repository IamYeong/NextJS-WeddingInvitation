import { isValidWritingDuration } from "@/server/domain/invitation/entity/LoadingSettings";
import { getAdminAuthService } from "@/server/data/adminComposition";
import { getAdminSession } from "@/server/api/admin-auth/session";
import { getInvitationRepository } from "@/server/api/invitation/repository";
import { createPublishInvitation } from "@/server/domain/invitation/usecase/publishInvitation";
import { sectionCatalog } from "@/server/domain/invitation/entity/catalog";
import { isPublicMediaUrl } from "@/server/domain/invitation/entity/publicMediaUrl";
import type { InvitationSection } from "@/server/domain/invitation/entity/Invitation";
import { isValidGalleryLayout } from "@/server/domain/invitation/entity/galleryLayout";
import { isValidSectionText } from "@/server/domain/invitation/entity/sectionText";
import { isValidDisplayMode } from "@/server/domain/invitation/entity/Invitation";
import { checkDriveImage, checkDriveVideo } from "@/server/data/driveImageComposition";
import { driveImageUrl } from "@/server/domain/media-publishing/entity/driveImage";

export async function publishLayout(request: Request) {
  if (!await getAdminSession()) return Response.json({ message: "관리자 로그인이 필요합니다." }, { status: 401 });
  if (!getAdminAuthService().isTrustedOrigin(request.headers.get("origin"))) return Response.json({ message: "요청이 거부되었습니다." }, { status: 403 });
  let sections: InvitationSection[];
  let writingDurationMs: number | undefined;
  try {
    const data: unknown = await request.json();
    if (!data || typeof data !== "object" || !("sections" in data) || !Array.isArray(data.sections)) throw new Error();
    sections = data.sections as InvitationSection[];
    if ("writingDurationMs" in data) {
      if (!isValidWritingDuration(data.writingDurationMs)) throw new Error();
      writingDurationMs = data.writingDurationMs as number;
    }
    const components = new Set<string>();
    for (const item of sections) {
      const definition = sectionCatalog[item.component];
      if (!definition || components.has(item.component) || !Array.isArray(item.media) || item.media.length > definition.maxMedia) throw new Error();
      if (item.galleryLayout !== undefined && (item.component !== "photo-book" || !isValidGalleryLayout(item.galleryLayout))) throw new Error();
      if (!isValidDisplayMode(item.component, item.displayMode) || (item.text !== undefined && !isValidSectionText(item.component, item.text))) throw new Error();
      components.add(item.component);
      if (item.media.some(media => !media || typeof media.id !== "string" || typeof media.url !== "string" || !definition.accept.includes(media.type))) throw new Error();
    }
  } catch { return Response.json({ message: "청첩장 구성이 올바르지 않습니다." }, { status: 400 }); }
  try {
    const repository = getInvitationRepository();
    const existing = await repository.getPublished();
    const existingUrls = new Set(existing?.sections.flatMap(section => section.media.map(media => media.url)) ?? []);
    const validatedDriveIds = new Set<string>();
    const bundled = /^\/_next\/static\/media\/(?:gallery-0[1-6]|cover-reference|closing-reference|invite-handwriting|groom-portrait|bride-portrait|groom-letter|bride-letter)\.[a-zA-Z0-9]+\.webp$/;
    for (const section of sections) {
      for (const media of section.media) {
        if (!/^[a-zA-Z0-9_-]+$/.test(media.id) || media.url !== `/api/admin/media/${media.id}/thumbnail`) continue;
        try { await (media.type === "video" ? checkDriveVideo(media.id) : checkDriveImage(media.id)); }
        catch (error) { return Response.json({ message: error instanceof Error ? error.message : "Drive 사진을 확인하지 못했습니다." }, { status: 400 }); }
        validatedDriveIds.add(media.id);
        media.url = driveImageUrl(media.id);
      }
    }
    if (sections.some(section => section.media.some(media => !existingUrls.has(media.url) && !bundled.test(media.url) && !(media.id.startsWith("public-url:") && isPublicMediaUrl(media.url)) && !(validatedDriveIds.has(media.id) && media.url === driveImageUrl(media.id))))) {
      return Response.json({ message: "Drive 미디어의 공개 저장소 연결이 완료되지 않았습니다." }, { status: 503 });
    }
    const result = await createPublishInvitation(repository)(sections, writingDurationMs ?? existing?.writingDurationMs);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ message: "청첩장을 적용하지 못했습니다." }, { status: 503 }); }
}
