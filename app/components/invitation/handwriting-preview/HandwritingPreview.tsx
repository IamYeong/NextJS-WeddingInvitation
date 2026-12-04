"use client";

import { useState } from "react";
import Link from "next/link";
import Handwriting from "../loading/Handwriting";
import loading from "../loading/InvitationLoading.module.css";
import styles from "./HandwritingPreview.module.css";
import { CoverVariantProvider } from "@/app/components/papillon/introduction/CoverVariant";
import type { CoverVariant } from "@/app/components/papillon/introduction/CoverVariant";

export default function HandwritingPreview({ variant }: { variant: CoverVariant }) {
  const [replay, setReplay] = useState(0);
  return <CoverVariantProvider variant={variant}>
    <main className={styles.preview} aria-label={`손글씨 필기 비교 ${variant}`}>
      <div className={loading.loadingScene} aria-hidden="true">
        <div className={loading.envelope}>
          <Handwriting key={replay} />
          <span className={loading.loadingDots}><span /><span /><span /></span>
        </div>
      </div>
      <nav className={styles.controls} aria-label="시안 조작">
        <span>{variant.toUpperCase()} · 필기 비교</span>
        <button type="button" onClick={() => setReplay(value => value + 1)}>다시 보기</button>
        <Link href="/" prefetch={false}>청첩장 보기</Link>
      </nav>
    </main>
  </CoverVariantProvider>;
}
