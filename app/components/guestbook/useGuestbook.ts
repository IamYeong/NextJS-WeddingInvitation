"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

type Guest = {
  nickname: string;
  provider: "anonymous" | "kakao" | "naver" | "google";
};

type Message = {
  id: string;
  authorNickname: string;
  content: string;
  createdAt: string;
};

export const PAGE_SIZE = 5;
const DRAFT_KEY = "guestbook-draft";
export const providers = [
  { id: "kakao", name: "카카오" },
  { id: "naver", name: "네이버" },
  { id: "google", name: "구글" },
] as const;

export function useGuestbook() {
  const router = useRouter();
  const [mode, setMode] = useState<"cover" | "write" | "select">("cover");
  const [leavingCover, setLeavingCover] = useState(false);
  const [returnPhase, setReturnPhase] = useState<"idle" | "gathering" | "lifting">("idle");
  const deckRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [guest, setGuest] = useState<Guest | null>(null);
  const [guestStatus, setGuestStatus] = useState<"loading" | "ready" | "error">("loading");
  const [messages, setMessages] = useState<Message[]>([]);
  const [listStatus, setListStatus] = useState<"loading" | "ready" | "error">("loading");
  const [draft, setDraft] = useState("");
  const [page, setPage] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [flyingCard, setFlyingCard] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const pendingMessage = useRef<Message | null>(null);
  const busy = useRef(false);
  const authenticated = guest && guest.provider !== "anonymous";
  const totalPages = Math.max(1, Math.ceil(messages.length / PAGE_SIZE));

  async function loadMessages() {
    setListStatus("loading");
    try {
      const response = await fetch("/api/comments", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const body = await response.json();
      setMessages(body.comments);
      setListStatus("ready");
    } catch {
      setListStatus("error");
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function initialize() {
      const url = new URL(window.location.href);
      if (url.searchParams.has("login")) {
        setMode("write");
        try {
          setDraft(sessionStorage.getItem(DRAFT_KEY) ?? "");
        } catch {}
        if (url.searchParams.get("login") !== "success") {
          setNotice("로그인이 완료되지 않았어요. 다시 선택해주세요.");
        }
        url.searchParams.delete("login");
        window.history.replaceState(null, "", url);
      }
      await Promise.allSettled([
        fetch("/api/guest/me", { cache: "no-store", signal: controller.signal })
          .then(async (response) => {
            if (!response.ok) throw new Error();
            const body = await response.json();
            setGuest(body.guest);
            setGuestStatus("ready");
          })
          .catch(() => {
            if (!controller.signal.aborted) setGuestStatus("error");
          }),
        fetch("/api/comments", { cache: "no-store", signal: controller.signal })
          .then(async (response) => {
            if (!response.ok) throw new Error();
            const body = await response.json();
            setMessages(body.comments);
            setListStatus("ready");
          })
          .catch(() => {
            if (!controller.signal.aborted) setListStatus("error");
          }),
      ]);
    }
    void initialize();
    return () => controller.abort();
  }, []);

  function openCard(nextMode: "write" | "select") {
    if (returnPhase !== "idle") return;
    setNotice("");
    setLeavingCover(true);
    setMode(nextMode);
  }

  function login(provider: string) {
    if (!providers.some((item) => item.id === provider)) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, draft);
    } catch {}
    const returnTo = window.location.pathname;
    router.push(`/api/oauth/login/${provider}?returnTo=${encodeURIComponent(returnTo)}`);
  }

  async function submit(cardId?: string) {
    if (busy.current || returnPhase !== "idle" || leavingCover || (!cardId && (!authenticated || !draft.trim()))) return;
    busy.current = true;
    setSubmitting(true);
    setNotice("");
    try {
      const response = await fetch(cardId ? "/api/guestbook/cards" : "/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cardId ? { cardId } : { content: draft.trim() }),
      });
      if (!response.ok) {
        if (response.status === 401) {
          setGuest(null);
          setGuestStatus("ready");
          throw new Error("로그인이 만료되었어요. 다시 로그인해주세요.");
        }
        throw new Error("카드를 보내지 못했어요. 잠시 후 다시 시도해주세요.");
      }
      const body = await response.json();
      pendingMessage.current = body.comment;
      setFlyingCard(cardId ?? "write");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "카드를 보내지 못했어요.");
      busy.current = false;
      setSubmitting(false);
    }
  }

  function finishSending() {
    const message = pendingMessage.current;
    if (!message) return;
    pendingMessage.current = null;
    setMessages((current) => [message, ...current]);
    setListStatus("ready");
    setPage(1);
    setDraft("");
    try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
    if (mode === "write") setMode("cover");
    setFlyingCard(null);
    setSubmitting(false);
    busy.current = false;
    setNotice("축하의 마음이 전해졌어요. 감사합니다!");
  }

  function goBack() {
    if (busy.current || leavingCover || returnPhase !== "idle") return;
    setNotice("");
    if (mode === "select" && deckRef.current && carouselRef.current) {
      const deck = deckRef.current.getBoundingClientRect();
      for (const card of carouselRef.current.querySelectorAll<HTMLElement>("button")) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--gather-x", `${deck.left + deck.width / 2 - rect.left - rect.width / 2}px`);
        card.style.setProperty("--gather-y", `${deck.top - rect.top + 40}px`);
      }
      setReturnPhase("gathering");
    } else {
      setReturnPhase("lifting");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  return { authenticated, listStatus, messages, mode, returnPhase, deckRef, leavingCover, setMode, setReturnPhase, setLeavingCover, openCard, flyingCard, handleSubmit, finishSending, goBack, submitting, draft, setDraft, guest, login, guestStatus, carouselRef, submit, notice, loadMessages, page, setPage, totalPages };
}
