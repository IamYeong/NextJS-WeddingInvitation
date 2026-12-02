import type { Metadata } from "next";
import { cache } from "react";
import InvitationView from "@/app/components/invitation/InvitationView";
import { defaultSections } from "@/app/components/invitation/defaultSections";
import { getInvitationRepository } from "@/server/api/invitation/repository";
import { wedding } from "@/app/content/wedding";
import { getWeddingCouple, getWeddingFamily } from "@/server/wedding/getWeddingCouple";
import { formatCoupleNames } from "@/app/content/couple";

const getSections = cache(async () => {
  try {
    return (await getInvitationRepository().getPublished())?.sections ?? defaultSections;
  } catch {
    console.error("청첩장 설정을 불러오지 못해 기본 구성을 표시합니다.");
    return defaultSections;
  }
});

export async function generateMetadata(): Promise<Metadata> {
  const [couple, sections] = await Promise.all([getWeddingCouple(), getSections()]);
  const invitation = sections.find(section => section.component === "invitation")?.text;
  const names = invitation?.groomName !== undefined || invitation?.brideName !== undefined
    ? `${invitation?.groomName ?? couple.groom.fullName} & ${invitation?.brideName ?? couple.bride.fullName}`
    : formatCoupleNames(couple, "fullName");
  return { title: `${names}의 결혼식에 초대합니다`, description: `${invitation?.date ?? wedding.date}, ${invitation?.venue ?? wedding.venue}. 우리의 새로운 시작에 함께해 주세요.` };
}
export default async function Home() {
  const [couple, family, sections] = await Promise.all([getWeddingCouple(), getWeddingFamily(), getSections()]);
  return <main><InvitationView sections={sections} couple={couple} family={family} /></main>;
}
