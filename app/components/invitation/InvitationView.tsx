"use client";

import { useMemo, useState } from "react";
import type { LetterMode } from "@/app/components/papillon/introduction/types";
import BackgroundMusic from "@/app/components/papillon/music/BackgroundMusic";
import Cover from "@/app/components/papillon/introduction/Cover";
import { useCoverVariant } from "@/app/components/papillon/introduction/CoverVariant";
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
import { sectionText } from "@/server/domain/invitation/entity/sectionText";
import { wedding } from "@/app/content/wedding";
import type { InvitationSection } from "@/server/domain/invitation/entity/Invitation";
import styles from "./InvitationView.module.css";
import InvitationLoading from "./loading/InvitationLoading";

export default function InvitationView({ sections, couple, family, preview = false }: { sections: InvitationSection[]; couple: CoupleNames; family?: FamilyNames; preview?: boolean }) {
  const coverVariant = useCoverVariant() ?? "v4";
  const [guestLetterMode, setGuestLetterMode] = useState<LetterMode | null>(null);
  const images = useMemo(() => sections.flatMap(section => section.media.filter(item => item.type === "image").map(item => item.url)), [sections]);
  const groomParents = family?.groomParents.join(" · ") ?? "";
  const brideParents = family?.brideParents.join(" · ") ?? "";
  const invitationText = sections.find(section => section.component === "invitation")?.text;
  const coverText = sections.find(section => section.component === "cover")?.text;
  const groom = { name: sectionText("invitation", invitationText, "groomName"), englishName: sectionText("cover", coverText, "groomEnglish"), familyDescription: groomParents ? `${groomParents}의 아들` : undefined };
  const bride = { name: sectionText("invitation", invitationText, "brideName"), englishName: sectionText("cover", coverText, "brideEnglish"), familyDescription: brideParents ? `${brideParents}의 딸` : undefined };
  const page = <div className={`${styles.page} ${coverVariant === "v3" || coverVariant === "v4" ? styles.unclipped : ""}`}>{!preview && <BackgroundMusic />}{sections.map(section => {
    const media = section.media.map(item => ({ id: item.id, src: preview ? videoPreviewSource(item) : item.url, alt: item.alt, type: item.type }));
    const photo = (index: number) => media[index] ? { src: media[index].src, alt: media[index].alt, type: media[index].type } : undefined;
    const text = (key: string) => sectionText(section.component, section.text, key);
    const calendarDate = section.component === "calendar" ? text("date").split("-").map(Number) : [wedding.year, wedding.month, wedding.day];
    const [year, month, day] = calendarDate.length === 3 && calendarDate.every(Number.isFinite) && calendarDate[1] >= 1 && calendarDate[1] <= 12 && calendarDate[2] >= 1 && calendarDate[2] <= 31 ? calendarDate : [wedding.year, wedding.month, wedding.day];
    const nodes: Record<string, React.ReactNode> = {
      cover: <Cover groom={groom} bride={bride} photo={photo(0)} date={text("date")} venue={text("venue")} />,
      invitation: <Invitation groomLabel={text("groomLabel")} brideLabel={text("brideLabel")} title={text("title")} contactLabel={text("contact")} groom={{ ...groom, photo: photo(0) }} bride={{ ...bride, photo: photo(1) }} message={text("message")} handwrittenMessage={photo(2)} mode={guestLetterMode ?? (section.displayMode === "text" ? "text" : "handwriting")} onModeChange={setGuestLetterMode} date={text("date")} venue={text("venue")} />,
      media: <WeddingMedia media={media[0]} />,
      letters: <Letters title={text("title")} groomTitle={text("groomTitle")} brideTitle={text("brideTitle")} groom={{ image: photo(0), sender: groomParents, message: text("groomMessage") }} bride={{ image: photo(1), sender: brideParents, message: text("brideMessage") }} mode={guestLetterMode ?? (section.displayMode === "text" ? "text" : "handwriting")} onModeChange={setGuestLetterMode} />,
      calendar: <Calendar year={year} month={month} day={day} groomName={groom.name} brideName={bride.name} title={text("title")} countdownLabel={text("countdown")} />,
      "photo-book": <PhotoBook media={media} displayMode={section.displayMode === "thumbnail" ? "thumbnail" : "gallery"} title={text("title")} empty={text("empty")} />,
      location: <Location title={text("title")} venueName={text("venue")} address={text("address")} subwayTitle={text("subwayTitle")} busTitle={text("busTitle")} parkingTitle={text("parkingTitle")} subway={text("subway")} parking={text("parking")} busRoutes={[text("busGeneral"), text("busTrunk"), text("busBranch"), text("busExpress")]} busLabels={[text("busGeneralLabel"), text("busTrunkLabel"), text("busBranchLabel"), text("busExpressLabel")]} navigationLabels={[text("navNaver"), text("navKakao"), text("navGoogle")]} />,
      guestbook: preview ? <section><h2>Guest Book</h2><p>방명록 미리보기</p></section> : <Guestbook title={text("title")} writeLabel={text("write")} loginMessage={text("login")} />,
      information: <Information title={text("title")} items={[
        { title: text("trafficTitle"), paragraphs: [text("traffic").split("\n")] },
        { title: text("shuttleTitle"), paragraphs: [[text("shuttleRoute")], [
          { label: text("shuttlePlaceLabel"), value: text("shuttlePlace") },
          { label: text("shuttleTimeLabel"), value: text("shuttleTime") },
          { label: text("shuttleVehicleLabel"), value: text("shuttleVehicle") },
        ], text("shuttleNote").split("\n")] },
      ]} />,
      accounts: <WeddingGift title={text("title")} groomTitle={text("groomTitle")} brideTitle={text("brideTitle")} copyLabel={text("copy")} />,
      celebration: <Celebration photo={media[0]} title={text("title")} help={text("help")} copyLabel={text("copy")} shareLabel={text("share")} />,
      legacy: preview ? <section>기존 청첩장</section> : <WeddingHome couple={couple} />,
    };
    return <div key={section.id}>{nodes[section.component] ?? null}</div>;
  })}</div>;
  return preview ? page : <InvitationLoading images={images}>{page}</InvitationLoading>;
}
