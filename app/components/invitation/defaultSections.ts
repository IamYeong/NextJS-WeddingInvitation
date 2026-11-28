import photo1 from "@/app/assets/papillon/gallery-01.webp";
import photo2 from "@/app/assets/papillon/gallery-02.webp";
import photo3 from "@/app/assets/papillon/gallery-03.webp";
import photo4 from "@/app/assets/papillon/gallery-04.webp";
import photo5 from "@/app/assets/papillon/gallery-05.webp";
import photo6 from "@/app/assets/papillon/gallery-06.webp";
import inviteHandwriting from "@/app/assets/papillon/invite-handwriting.webp";
import groomPortrait from "@/app/assets/papillon/groom-portrait.webp";
import bridePortrait from "@/app/assets/papillon/bride-portrait.webp";
import groomLetter from "@/app/assets/papillon/groom-letter.webp";
import brideLetter from "@/app/assets/papillon/bride-letter.webp";
import type { InvitationSection } from "@/server/domain/invitation/entity/Invitation";

const photos = [photo1, photo2, photo3, photo4, photo5, photo6].map((photo, index) => ({ id: `initial-${index + 1}`, url: photo.src, alt: `웨딩 사진 ${index + 1}`, type: "image" as const }));
const image = (id: string, source: { src: string }, alt: string) => ({ id, url: source.src, alt, type: "image" as const });
const invitationMedia = [image("groom-portrait", groomPortrait, "신랑 사진"), image("bride-portrait", bridePortrait, "신부 사진"), image("invite-handwriting", inviteHandwriting, "손글씨 초대글")];
const letterMedia = [image("groom-letter", groomLetter, "신랑 가족 손글씨 편지"), image("bride-letter", brideLetter, "신부 가족 손글씨 편지")];
const types = ["cover", "invitation", "media", "letters", "calendar", "photo-book", "location", "guestbook", "information", "accounts", "celebration"];
export const defaultSections: InvitationSection[] = types.map(component => ({ id: component, component, media: component === "cover" ? [photos[0]] : component === "photo-book" ? photos : component === "invitation" ? invitationMedia : component === "letters" ? letterMedia : component === "celebration" ? [photos[5]] : [] }));
