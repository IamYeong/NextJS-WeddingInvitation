"use client";

import Cover from "@/app/components/papillon/introduction/Cover";
import Invitation from "@/app/components/papillon/introduction/Invitation";
import Letters from "@/app/components/papillon/introduction/Letters";
import Calendar from "@/app/components/papillon/introduction/Calendar";
import WeddingMedia from "@/app/components/papillon/media/WeddingMedia";
import PhotoBook from "@/app/components/papillon/photo-book/PhotoBook";
import Celebration from "@/app/components/papillon/celebration/Celebration";
import Location from "@/app/components/papillon/details/Location";
import Guestbook from "@/app/components/papillon/details/Guestbook";
import WeddingGift from "@/app/components/papillon/details/WeddingGift";
import Information from "@/app/components/papillon/details/Information";
import WeddingHome from "@/app/components/wedding-home/WeddingHome";
import type { CoupleNames } from "@/app/content/couple";
import { wedding } from "@/app/content/wedding";
import type { InvitationSection } from "@/server/domain/invitation/entity/Invitation";
import styles from "./InvitationView.module.css";

export default function InvitationView({ sections, couple, preview = false }: { sections: InvitationSection[]; couple: CoupleNames; preview?: boolean }) {
  const groom = { name: couple.groom.fullName || "신랑" };
  const bride = { name: couple.bride.fullName || "신부" };
  return <div className={styles.page}>{sections.map(section => {
    const media = section.media.map(item => ({ id: item.id, src: item.url, alt: item.alt, type: item.type }));
    const photo = (index: number) => media[index] ? { src: media[index].src, alt: media[index].alt } : undefined;
    const nodes: Record<string, React.ReactNode> = {
      cover: <Cover groom={groom} bride={bride} photo={photo(0)} date={wedding.date} venue={wedding.venue} />,
      invitation: <Invitation groom={{ ...groom, photo: photo(0) }} bride={{ ...bride, photo: photo(1) }} message={wedding.overview.message} handwrittenMessage={photo(2)} date={wedding.date} venue={wedding.venue} />,
      media: <WeddingMedia media={media[0]} />,
      letters: <Letters groom={{ image: photo(0) }} bride={{ image: photo(1) }} />,
      calendar: <Calendar year={wedding.year} month={wedding.month} day={wedding.day} groomName={groom.name} brideName={bride.name} />,
      "photo-book": <PhotoBook media={media} />,
      location: <Location />,
      guestbook: preview ? <section><h2>Guest Book</h2><p>방명록 미리보기</p></section> : <Guestbook />,
      information: <Information items={[{ title: "예식 안내", description: "주차와 식사에 관한 자세한 안내는 추후 전해드리겠습니다." }]} />,
      accounts: <WeddingGift />,
      celebration: <Celebration photo={media[0]} />,
      legacy: preview ? <section>기존 청첩장</section> : <WeddingHome couple={couple} />,
    };
    return <div key={section.id}>{nodes[section.component] ?? null}</div>;
  })}</div>;
}
