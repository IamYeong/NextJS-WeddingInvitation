"use client";

import { useEffect, useState } from "react";
import styles from "./Guestbook.module.css";

type Message = { id: string; authorNickname: string; content: string; createdAt: string };
type Guest = { nickname: string; provider: string };
const pageSize = 5;

export default function Guestbook() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [guest, setGuest] = useState<Guest | null>(null);
  const [page, setPage] = useState(1);
  const [content, setContent] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const pages = Math.max(1, Math.ceil(messages.length / pageSize));
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const [comments, current] = await Promise.all([
          fetch("/api/comments", { cache: "no-store", signal: controller.signal }),
          fetch("/api/guest/me", { cache: "no-store", signal: controller.signal }),
        ]);
        if (!comments.ok || !current.ok) throw new Error();
        const list = await comments.json() as { comments: Message[] };
        const session = await current.json() as { guest: Guest | null };
        setMessages(list.comments); setGuest(session.guest);
      } catch { if (!controller.signal.aborted) setNotice("방명록을 불러오지 못했어요."); }
    }
    void load();
    return () => controller.abort();
  }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guest || !content.trim() || submitting) return;
    setSubmitting(true); setNotice("");
    try {
      const response = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
      if (!response.ok) throw new Error();
      const result = await response.json() as { comment: Message };
      setMessages(current => [result.comment, ...current]); setContent(""); setPage(1); setNotice("축하 메시지를 남겼어요.");
    } catch { setNotice("메시지를 남기지 못했어요. 다시 시도해주세요."); }
    finally { setSubmitting(false); }
  }
  return <section className={styles.section} aria-labelledby="papillon-guestbook-title">
    <h2 id="papillon-guestbook-title">Guest Book</h2>
    <p className={styles.intro}>따뜻한 축하의 한마디를 남겨주세요.</p>
    <div className={styles.list}>{messages.slice((page - 1) * pageSize, page * pageSize).map(message =>
      <article key={message.id} className={styles.card}><strong>{message.authorNickname}</strong><p>{message.content}</p></article>)}</div>
    <nav className={styles.pages} aria-label="방명록 페이지">
      <button disabled={page <= 1} onClick={() => setPage(page - 1)}>이전</button><span>{page} / {pages}</span><button disabled={page >= pages} onClick={() => setPage(page + 1)}>다음</button>
    </nav>
    {guest && guest.provider !== "anonymous" ? <form onSubmit={submit} className={styles.form}>
      <label htmlFor="papillon-message">축하 메시지</label>
      <textarea id="papillon-message" value={content} onChange={event => setContent(event.target.value)} maxLength={500} required />
      <button disabled={submitting} type="submit">축하 메시지 남기기</button>
    </form> : <div className={styles.login}><p>메시지를 남기려면 로그인해주세요.</p>
      {["kakao", "naver", "google"].map(provider => <a key={provider} href={`/api/oauth/login/${provider}?returnTo=${encodeURIComponent("/")}`}>{provider} 로그인</a>)}
    </div>}
    <p role="status" className={styles.notice}>{notice}</p>
  </section>;
}
