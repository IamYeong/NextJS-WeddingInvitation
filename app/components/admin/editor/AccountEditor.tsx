"use client";

import { useEffect, useState } from "react";
import type { FamilyAccount, FamilyRole } from "@/server/domain/family-accounts/entity/FamilyAccount";
import styles from "./admin.module.css";

const roleLabels: Record<FamilyRole, string> = {
  groom: "신랑", groomFather: "신랑 아버지", groomMother: "신랑 어머니",
  bride: "신부", brideFather: "신부 아버지", brideMother: "신부 어머니",
};

export default function AccountEditor() {
  const [accounts, setAccounts] = useState<FamilyAccount[] | null>(null);
  const [drafts, setDrafts] = useState<Partial<Record<FamilyRole, string>>>({});
  const [saving, setSaving] = useState<FamilyRole | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/family-accounts", { cache: "no-store", signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error(); return response.json(); })
      .then((data: { accounts: FamilyAccount[] }) => { setAccounts(data.accounts); setDrafts(Object.fromEntries(data.accounts.map(account => [account.role, account.accountNumber]))); })
      .catch(() => { if (!controller.signal.aborted) setMessage("계좌 정보를 불러오지 못했습니다."); });
    return () => controller.abort();
  }, []);
  async function save(account: FamilyAccount) {
    setSaving(account.role); setMessage("");
    try {
      const response = await fetch("/api/admin/accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: account.role, previous: account.accountNumber, value: drafts[account.role] ?? "" }) });
      const result: { accountNumber?: string; message?: string } = await response.json();
      if (!response.ok || typeof result.accountNumber !== "string") throw new Error(result.message || "저장하지 못했습니다.");
      const value = result.accountNumber;
      setAccounts(current => current?.map(item => item.role === account.role ? { ...item, accountNumber: value } : item) ?? null);
      setDrafts(current => ({ ...current, [account.role]: value }));
      setMessage(`${roleLabels[account.role]} 계좌 정보를 저장했습니다.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "저장하지 못했습니다."); }
    finally { setSaving(null); }
  }
  return <fieldset className={styles.textFields}>
    <legend>계좌 정보</legend>
    <p className={styles.hint}>은행명과 계좌번호를 함께 입력해도 됩니다. 하객 화면에는 모두 표시되며 복사할 때는 계좌번호만 복사됩니다. 각 항목은 저장 즉시 반영됩니다.</p>
    {accounts?.map(account => <div key={account.role}>
      <label className={styles.textField}>{roleLabels[account.role]} · {account.name}{account.bankName ? ` (${account.bankName})` : ""}
        <input aria-label={`${roleLabels[account.role]} 은행명과 계좌번호`} value={drafts[account.role] ?? ""} maxLength={200} onChange={event => setDrafts(current => ({ ...current, [account.role]: event.target.value }))} />
      </label>
      <button type="button" className={styles.secondary} disabled={saving !== null || (drafts[account.role] ?? "") === account.accountNumber} onClick={() => void save(account)}>{saving === account.role ? "저장 중…" : "계좌 저장"}</button>
    </div>)}
    {accounts?.length === 0 && <p>등록된 계좌 정보가 없습니다.</p>}
    {message && <p role="status">{message}</p>}
  </fieldset>;
}
