"use client";

import { useEffect, useState } from "react";
import type { FamilyAccount, FamilyRole } from "@/server/domain/family-accounts/entity/FamilyAccount";
import styles from "./WeddingGift.module.css";

const groups: { title: string; roles: FamilyRole[] }[] = [
  { title: "신랑측 계좌번호", roles: ["groom", "groomFather", "groomMother"] },
  { title: "신부측 계좌번호", roles: ["bride", "brideFather", "brideMother"] },
];

export default function WeddingGift() {
  const [accounts, setAccounts] = useState<FamilyAccount[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/family-accounts", { cache: "no-store", signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error(); return response.json(); })
      .then((data: { accounts: FamilyAccount[] }) => { setAccounts(data.accounts); setStatus("ready"); })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [attempt]);
  async function copy(account: FamilyAccount) {
    try { await navigator.clipboard.writeText(account.accountNumber); setNotice(`${account.name} 님의 계좌번호를 복사했어요.`); }
    catch { setNotice("복사하지 못했어요. 계좌번호를 길게 눌러 복사해주세요."); }
  }
  return <section className={styles.section} aria-labelledby="papillon-gift-title" data-initial-status={status}>
    <h2 id="papillon-gift-title">Wedding Gift</h2>
    <p className={styles.intro}>축복해 주시는 따뜻한 마음에 감사드립니다.</p>
    <div className={styles.groups} aria-busy={status === "loading"}>
      {status === "loading" && <p role="status">계좌 정보를 불러오고 있어요.</p>}
      {status === "error" && <p>계좌 정보를 불러오지 못했어요. <button onClick={() => { setStatus("loading"); setAttempt(value => value + 1); }}>다시 시도</button></p>}
      {status === "ready" && accounts.length === 0 && <p>계좌 정보를 준비하고 있어요.</p>}
      {status === "ready" && groups.map(group => {
        const members = group.roles.flatMap(role => accounts.filter(account => account.role === role));
        if (!members.length) return null;
        return <details key={group.title}><summary>{group.title}<span className={styles.chevron} aria-hidden="true" /></summary>
          {members.map(account => <article className={styles.member} key={account.role}>
            <div><strong>{account.name}</strong><p>{account.accountNumber || "계좌 정보를 준비하고 있어요."}</p></div>
            {account.accountNumber && <button onClick={() => void copy(account)} aria-label={`${account.name} 계좌 복사`}>계좌 복사</button>}
          </article>)}
        </details>;
      })}
    </div>
    <p className={styles.notice} role="status" aria-live="polite">{notice}</p>
  </section>;
}
