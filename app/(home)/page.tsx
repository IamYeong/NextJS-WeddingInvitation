import type { Metadata } from "next";
import InvitationView from "@/app/components/invitation/InvitationView";
import { defaultSections } from "@/app/components/invitation/defaultSections";
import { getInvitationRepository } from "@/server/api/invitation/repository";
import { wedding } from "@/app/content/wedding";
import { getWeddingCouple, getWeddingFamily } from "@/server/wedding/getWeddingCouple";
import { formatCoupleNames } from "@/app/content/couple";

export async function generateMetadata(): Promise<Metadata> {
  const couple = await getWeddingCouple();
  return { title: `${formatCoupleNames(couple, "fullName")}의 결혼식에 초대합니다`, description: `${wedding.date}, ${wedding.venue}. 우리의 새로운 시작에 함께해 주세요.` };
}
export default async function Home() {
  const [couple, family] = await Promise.all([getWeddingCouple(), getWeddingFamily()]);
  let sections = defaultSections;
  try {
    sections = (await getInvitationRepository().getPublished())?.sections ?? defaultSections;
  } catch {
    console.error("청첩장 설정을 불러오지 못해 기본 구성을 표시합니다.");
  }
  return <main><InvitationView sections={sections} couple={couple} family={family} /></main>;
}
