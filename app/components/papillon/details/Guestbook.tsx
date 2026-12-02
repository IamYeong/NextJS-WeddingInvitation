"use client";

import { useEffect, useState } from "react";
import { guestbookClient } from "@/app/components/guestbook/guestbookClient";
import styles from "./Guestbook.module.css";

type Message = { id: string; authorNickname: string; content: string; createdAt: string };
type Guest = { nickname: string; provider: string };
const pageSize = 5;

export default function Guestbook({ title = "Guest Book", writeLabel = "축하 메시지 남기기", loginMessage = "메시지를 남기려면 로그인해주세요." }: { title?: string; writeLabel?: string; loginMessage?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [guest, setGuest] = useState<Guest | null>(null);
  const [page, setPage] = useState(1);
  const [content, setContent] = useState("");
  const [writing, setWriting] = useState(false);
  const [notice, setNotice] = useState("");
  const [guestStatus, setGuestStatus] = useState<"loading" | "ready" | "error">("loading");
  const [initialStatus, setInitialStatus] = useState<"loading" | "ready" | "error">("loading");
  const [submitting, setSubmitting] = useState(false);
  const pages = Math.max(1, Math.ceil(messages.length / pageSize));
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const [comments, current] = await Promise.allSettled([
        guestbookClient.list.query(undefined, { signal: controller.signal }),
        guestbookClient.current.query(undefined, { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      setInitialStatus(comments.status === "fulfilled" && current.status === "fulfilled" ? "ready" : "error");
      if (comments.status === "fulfilled") setMessages(comments.value.comments);
      else setNotice("방명록을 불러오지 못했어요.");
      if (current.status === "fulfilled") {
        setGuest(current.value.guest);
        setGuestStatus("ready");
      } else setGuestStatus("error");
    }
    void load();
    return () => controller.abort();
  }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guest || !content.trim() || submitting) return;
    setSubmitting(true); setNotice("");
    try {
      const result = await guestbookClient.create.mutate({ content });
      setMessages(current => [result.comment, ...current]); setContent(""); setPage(1); setWriting(false); setNotice("축하 메시지를 남겼어요.");
    } catch { setNotice("메시지를 남기지 못했어요. 다시 시도해주세요."); }
    finally { setSubmitting(false); }
  }
  return <section className={styles.section} aria-labelledby="papillon-guestbook-title" data-initial-status={initialStatus}>
    <h2 id="papillon-guestbook-title">{title}</h2>
    <nav className={styles.pages} aria-label="방명록 페이지">
      <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="이전 방명록 페이지">〈</button>
      {Array.from({ length: pages }, (_, index) => <button type="button" key={index} aria-label={`방명록 ${index + 1}페이지`} aria-current={page === index + 1 ? "page" : undefined} onClick={() => setPage(index + 1)}>{index + 1}</button>)}
      <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="다음 방명록 페이지">〉</button>
    </nav>
    <div className={styles.list}>{messages.slice((page - 1) * pageSize, page * pageSize).map(message =>
      <article key={message.id} className={styles.card}><p>{message.content}</p><strong>{message.authorNickname}</strong></article>)}</div>
    <button className={styles.writeButton} type="button" onClick={() => setWriting(!writing)} aria-expanded={writing}>{writing ? "닫기" : writeLabel}</button>
    {writing && (guestStatus === "loading" ? <p role="status">로그인 상태를 확인하고 있어요.</p> : guestStatus === "error" ? <p role="status">로그인 상태를 확인하지 못했어요. 새로고침 후 다시 시도해주세요.</p> : guest && guest.provider !== "anonymous" ? <form onSubmit={submit} className={styles.form}>
      <label htmlFor="papillon-message">축하 메시지</label>
      <textarea id="papillon-message" value={content} onChange={event => setContent(event.target.value)} maxLength={500} required />
      <button disabled={submitting} type="submit">등록</button>
    </form> : <div className={styles.login}><p>{loginMessage}</p>
      {["kakao", "naver", "google"].map(provider => <a key={provider} href={`/api/oauth/login/${provider}?returnTo=${encodeURIComponent("/")}`}>{provider} 로그인</a>)}
    </div>)}
    <p role="status" className={styles.notice}>{notice}</p>
  </section>;
}
