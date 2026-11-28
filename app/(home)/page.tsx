import type { Metadata } from "next";
import WeddingHome from "@/app/components/wedding-home/WeddingHome";
import { wedding } from "@/app/content/wedding";
import { getWeddingCouple } from "@/server/wedding/getWeddingCouple";
import { formatCoupleNames } from "@/app/content/couple";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const couple = await getWeddingCouple();
  return {
    title: `${formatCoupleNames(couple, "fullName")}의 결혼식에 초대합니다`,
    description: `${wedding.date}, ${wedding.venue}. 우리의 새로운 시작에 함께해 주세요.`,
  };
}

export default async function Home() {
  const couple = await getWeddingCouple();
  return <main className={styles.page}><WeddingHome couple={couple} /></main>;
}
