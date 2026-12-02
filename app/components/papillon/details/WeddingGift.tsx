"use client";

import { useEffect, useState } from "react";
import { accountNumberForCopy } from "@/server/domain/family-accounts/entity/accountNumber";
import type { FamilyAccount, FamilyRole } from "@/server/domain/family-accounts/entity/FamilyAccount";
import styles from "./WeddingGift.module.css";

const groups: { title: string; roles: FamilyRole[] }[] = [
  { title: "신랑측 계좌번호", roles: ["groom", "groomFather", "groomMother"] },
  { title: "신부측 계좌번호", roles: ["bride", "brideFather", "brideMother"] },
];

export default function WeddingGift({ title = "Wedding Gift", groomTitle = "신랑측 계좌번호", brideTitle = "신부측 계좌번호", copyLabel = "계좌 복사" }: { title?: string; groomTitle?: string; brideTitle?: string; copyLabel?: string }) {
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
    const number = accountNumberForCopy(account.accountNumber);
    if (!number) { setNotice("계좌번호를 확인할 수 없어요. 표시된 정보를 확인해 주세요."); return; }
    try { await navigator.clipboard.writeText(number); setNotice(`${account.name} 님의 계좌번호를 복사했어요.`); }
    catch { setNotice("복사하지 못했어요. 계좌번호를 길게 눌러 복사해주세요."); }
  }
  return <section className={styles.section} aria-labelledby="papillon-gift-title" data-initial-status={status}>
    <h2 id="papillon-gift-title">{title}</h2>
    <div className={styles.groups} aria-busy={status === "loading"}>
      {status === "loading" && <p role="status">계좌 정보를 불러오고 있어요.</p>}
      {status === "error" && <p>계좌 정보를 불러오지 못했어요. <button onClick={() => { setStatus("loading"); setAttempt(value => value + 1); }}>다시 시도</button></p>}
      {status === "ready" && accounts.length === 0 && <p>계좌 정보를 준비하고 있어요.</p>}
      {status === "ready" && groups.map(group => {
        const members = group.roles.flatMap(role => accounts.filter(account => account.role === role));
        if (!members.length) return null;
        return <details key={group.title}><summary>{group.roles[0] === "groom" ? groomTitle : brideTitle}<span className={styles.chevron} aria-hidden="true" /></summary>
          {members.map(account => <article className={styles.member} key={account.role}>
            <div><strong>{account.name}</strong><p>{account.bankName && `${account.bankName} `}{account.accountNumber || "계좌 정보를 준비하고 있어요."}</p></div>
            {account.accountNumber && <button onClick={() => void copy(account)} aria-label={`${account.name} 계좌 복사`}>{copyLabel}</button>}
          </article>)}
        </details>;
      })}
    </div>
    <p className={styles.notice} role="status" aria-live="polite">{notice}</p>
  </section>;
}
