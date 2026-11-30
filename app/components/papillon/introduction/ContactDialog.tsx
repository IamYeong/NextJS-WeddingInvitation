"use client";

import { useEffect, useState } from "react";
import type { RefObject } from "react";
import type { FamilyAccount } from "@/server/domain/family-accounts/entity/FamilyAccount";
import styles from "./Invitation.module.css";

const labels: Record<FamilyAccount["role"], string> = {
  groom: "신랑", groomFather: "신랑 아버지", groomMother: "신랑 어머니",
  bride: "신부", brideFather: "신부 아버지", brideMother: "신부 어머니",
};

export default function ContactDialog({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const [contacts, setContacts] = useState<FamilyAccount[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/family-accounts", { cache: "no-store", signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error(); return response.json() as Promise<{ accounts: FamilyAccount[] }>; })
      .then(result => { setContacts(result.accounts.filter(account => account.phone && /^\+?[\d -]{7,20}$/.test(account.phone))); setStatus("ready"); })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, []);
  return <dialog className={styles.dialog} ref={dialog} aria-labelledby="contact-dialog-title" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
    <h3 id="contact-dialog-title">축하 연락하기</h3>
    {status === "loading" ? <p role="status">연락처를 불러오고 있습니다.</p> : status === "error" ? <p role="status">연락처를 불러오지 못했습니다.</p> : contacts.length ?
      <ul className={styles.contacts}>{contacts.map(contact => <li key={contact.role}><span>{labels[contact.role]} {contact.name}</span><a href={`tel:${contact.phone!.replace(/[\s-]/g, "")}`} aria-label={`${contact.name} 전화하기`}>전화하기</a></li>)}</ul>
      : <p>연락처를 준비하고 있습니다.</p>}
    <button type="button" onClick={() => dialog.current?.close()}>닫기</button>
  </dialog>;
}
