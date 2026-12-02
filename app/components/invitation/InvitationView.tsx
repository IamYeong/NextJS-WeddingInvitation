"use client";

import { useMemo, useState } from "react";
import type { LetterMode } from "@/app/components/papillon/introduction/types";
import BackgroundMusic from "@/app/components/papillon/music/BackgroundMusic";
import Cover from "@/app/components/papillon/introduction/Cover";
import Invitation from "@/app/components/papillon/introduction/Invitation";
import Letters from "@/app/components/papillon/introduction/Letters";
import Calendar from "@/app/components/papillon/introduction/Calendar";
import { videoPreviewSource } from "@/app/components/papillon/media/previewSource";
import WeddingMedia from "@/app/components/papillon/media/WeddingMedia";
import PhotoBook from "@/app/components/papillon/photo-book/PhotoBook";
import Celebration from "@/app/components/papillon/celebration/Celebration";
import Location from "@/app/components/papillon/details/Location";
import Guestbook from "@/app/components/papillon/details/Guestbook";
import WeddingGift from "@/app/components/papillon/details/WeddingGift";
import Information from "@/app/components/papillon/details/Information";
import WeddingHome from "@/app/components/wedding-home/WeddingHome";
import type { CoupleNames, FamilyNames } from "@/app/content/couple";
import { wedding } from "@/app/content/wedding";
import type { InvitationSection } from "@/server/domain/invitation/entity/Invitation";
import styles from "./InvitationView.module.css";
import InvitationLoading from "./loading/InvitationLoading";

export default function InvitationView({ sections, couple, family, preview = false }: { sections: InvitationSection[]; couple: CoupleNames; family?: FamilyNames; preview?: boolean }) {
  const [guestLetterMode, setGuestLetterMode] = useState<LetterMode | null>(null);
  const images = useMemo(() => sections.flatMap(section => section.media.filter(item => item.type === "image").map(item => item.url)), [sections]);
  const groomParents = family?.groomParents.join(" · ") ?? "";
  const brideParents = family?.brideParents.join(" · ") ?? "";
  const groom = { name: couple.groom.givenName || "신랑", englishName: "Jin Yeong", familyDescription: groomParents ? `${groomParents}의 아들` : undefined };
  const bride = { name: couple.bride.givenName || "신부", englishName: "Ji Soo", familyDescription: brideParents ? `${brideParents}의 딸` : undefined };
  const page = <div className={styles.page}>{!preview && <BackgroundMusic />}{sections.map(section => {
    const media = section.media.map(item => ({ id: item.id, src: preview ? videoPreviewSource(item) : item.url, alt: item.alt, type: item.type }));
    const photo = (index: number) => media[index] ? { src: media[index].src, alt: media[index].alt, type: media[index].type } : undefined;
    const nodes: Record<string, React.ReactNode> = {
      cover: <Cover groom={groom} bride={bride} photo={photo(0)} date="2027. 1. 2. SAT. 2:00 PM" venue="THE CONVENTION SONGPA MUNJEONG" />,
      invitation: <Invitation groom={{ ...groom, photo: photo(0) }} bride={{ ...bride, photo: photo(1) }} message={wedding.overview.message} handwrittenMessage={photo(2)} mode={guestLetterMode ?? (section.displayMode === "text" ? "text" : "handwriting")} onModeChange={setGuestLetterMode} date={wedding.date} venue={wedding.venue} />,
      media: <WeddingMedia media={media[0]} />,
      letters: <Letters groom={{ image: photo(0), sender: groomParents, message: "사랑하는 아들 진영아!\n한 사람과 평생을 약속하고\n새로운 가정을 준비하는\n너를 보니 참 든든하고 대견하구나.\n앞으로 좋은 날도 어려운 날도\n함께 나누며 서로에게 힘이 되어주길 바란다.\n두 사람의 시작을 진심으로 축복한다!" }} bride={{ image: photo(1), sender: brideParents, message: "사랑하는 우리 딸, 지수야\n평생을 함께하고 싶은 사람을 만나\n새로운 출발을 앞두고 있구나.\n언제나 서로를 존중하며\n웃음이 머무는 가정을 만들어가길 바랄게.\n네가 걸어갈 앞날에 따뜻한\n행복이 오래 함께 하기를…" }} mode={guestLetterMode ?? (section.displayMode === "text" ? "text" : "handwriting")} onModeChange={setGuestLetterMode} />,
      calendar: <Calendar year={wedding.year} month={wedding.month} day={wedding.day} groomName={groom.name} brideName={bride.name} />,
      "photo-book": <PhotoBook media={media} displayMode={section.displayMode === "thumbnail" ? "thumbnail" : "gallery"} />,
      location: <Location />,
      guestbook: preview ? <section><h2>Guest Book</h2><p>방명록 미리보기</p></section> : <Guestbook />,
      information: <Information items={[
        { title: "교통 안내", paragraphs: [["교통이 혼잡할 수 있으므로", "대중교통을 이용을 권장드립니다."]] },
        { title: "대절버스 안내", paragraphs: [["당진 ↔ 서울"], [
          { label: "탑승장소", value: "신평성결교회 앞" },
          { label: "출발시간", value: "오전 10:00" },
          { label: "차량번호", value: "12가 3456" },
        ], ["탑승하실 분들은 신부측에 연락 부탁드립니다."]] },
      ]} />,
      accounts: <WeddingGift />,
      celebration: <Celebration photo={media[0]} />,
      legacy: preview ? <section>기존 청첩장</section> : <WeddingHome couple={couple} />,
    };
    return <div key={section.id}>{nodes[section.component] ?? null}</div>;
  })}</div>;
  return preview ? page : <InvitationLoading images={images}>{page}</InvitationLoading>;
}
