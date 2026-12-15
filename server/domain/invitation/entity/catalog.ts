type MediaType = "image" | "video";

type SectionDefinition = { title: string; maxMedia: number; accept: MediaType[] };

export const sectionCatalog: Record<string, SectionDefinition> = {
  cover: { title: "표지", maxMedia: 1, accept: ["image", "video"] },
  invitation: { title: "초대의 글과 프로필", maxMedia: 3, accept: ["image", "video"] },
  letters: { title: "가족의 편지", maxMedia: 2, accept: ["image", "video"] },
  calendar: { title: "예식 달력", maxMedia: 0, accept: [] },
  media: { title: "웨딩 미디어", maxMedia: 1, accept: ["image", "video"] },
  "photo-book": { title: "포토북", maxMedia: 500, accept: ["image", "video"] },
  location: { title: "오시는 길", maxMedia: 0, accept: [] },
  guestbook: { title: "방명록", maxMedia: 0, accept: [] },
  information: { title: "안내 사항", maxMedia: 0, accept: [] },
  accounts: { title: "마음 전하실 곳", maxMedia: 0, accept: [] },
  celebration: { title: "마지막 인사", maxMedia: 1, accept: ["image", "video"] },
  legacy: { title: "기존 청첩장", maxMedia: 0, accept: [] },
};
