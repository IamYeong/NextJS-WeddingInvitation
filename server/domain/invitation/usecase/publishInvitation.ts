import type { Invitation, InvitationSection } from "../entity/Invitation";
import { isValidGalleryLayout } from "../entity/galleryLayout.ts";
import { isValidSectionText } from "../entity/sectionText.ts";
import { isValidWritingDuration } from "../entity/LoadingSettings.ts";
import type { InvitationRepository } from "../repository/InvitationRepository";

export function createPublishInvitation(repository: InvitationRepository) {
  return async (sections: InvitationSection[], writingDurationMs?: number): Promise<Invitation> => {
    if (!Array.isArray(sections) || sections.length === 0) throw new Error("섹션이 필요합니다.");
    if (writingDurationMs !== undefined && !isValidWritingDuration(writingDurationMs)) throw new Error("로딩 속도가 올바르지 않습니다.");
    const ids = new Set<string>();
    for (const section of sections) {
      if (!section.id || section.id === "__loading__" || !section.component || ids.has(section.id) || !Array.isArray(section.media)) {
        throw new Error("섹션 구성이 올바르지 않습니다.");
      }
      ids.add(section.id);
      if (section.galleryLayout !== undefined && (section.component !== "photo-book" || !isValidGalleryLayout(section.galleryLayout))) throw new Error("갤러리 행과 열 설정이 올바르지 않습니다.");
      if (section.text !== undefined && !isValidSectionText(section.component, section.text)) throw new Error("섹션 문구가 올바르지 않습니다.");
      if (section.displayMode !== undefined && !(
        (["invitation", "letters"].includes(section.component) && ["handwriting", "text"].includes(section.displayMode)) ||
        (section.component === "photo-book" && ["gallery", "thumbnail"].includes(section.displayMode))
      )) throw new Error("섹션 표시 형식이 올바르지 않습니다.");
      for (const media of section.media) {
        if (!media.id || !media.url || !["image", "video"].includes(media.type) || typeof media.alt !== "string") {
          throw new Error("미디어 정보가 올바르지 않습니다.");
        }
      }
    }
    const invitation = { sections, ...(writingDurationMs === undefined ? {} : { writingDurationMs }), updatedAt: new Date().toISOString() };
    await repository.publish(invitation);
    return invitation;
  };
}
