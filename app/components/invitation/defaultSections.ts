import photo1 from "@/app/assets/papillon/gallery-01.webp";
import photo2 from "@/app/assets/papillon/gallery-02.webp";
import photo3 from "@/app/assets/papillon/gallery-03.webp";
import photo4 from "@/app/assets/papillon/gallery-04.webp";
import photo5 from "@/app/assets/papillon/gallery-05.webp";
import photo6 from "@/app/assets/papillon/gallery-06.webp";
import type { InvitationSection } from "@/server/domain/invitation/entity/Invitation";

const photos = [photo1, photo2, photo3, photo4, photo5, photo6].map((photo, index) => ({ id: `initial-${index + 1}`, url: photo.src, alt: `웨딩 사진 ${index + 1}`, type: "image" as const }));
const types = ["cover", "invitation", "media", "letters", "calendar", "photo-book", "location", "guestbook", "information", "accounts", "celebration"];
export const defaultSections: InvitationSection[] = types.map(component => ({ id: component, component, media: component === "cover" ? [photos[0]] : component === "photo-book" ? photos : component === "celebration" ? [photos[5]] : [] }));
