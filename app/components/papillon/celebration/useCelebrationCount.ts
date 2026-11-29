"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Batch = { id: string; count: number; sealed?: boolean };
const SESSION_KEY = "wedding-heart-tab";
const QUEUE_PREFIX = "wedding-heart-pending:";

async function requestJson<T>(url: string, options: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw new Error("request failed");
    return await response.json() as T;
  } finally { clearTimeout(timeout); }
}

export function useCelebrationCount() {
  const [count, setCount] = useState(0);
  const [offline, setOffline] = useState(false);
  const [initialStatus, setInitialStatus] = useState<"loading" | "ready" | "error">("loading");
  const batches = useRef<Batch[]>([]);
  const savedTotal = useRef(0);
  const sending = useRef<string | null>(null);
  const initializing = useRef(true);
  const storageKey = useRef("");
  const storageReady = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(true);

  const render = useCallback(() => {
    if (active.current) setCount(savedTotal.current + batches.current.reduce((sum, batch) => sum + batch.count, 0));
    try { if (storageKey.current) localStorage.setItem(storageKey.current, JSON.stringify(batches.current)); }
    catch { if (active.current) setOffline(true); }
  }, []);

  const initializeStorage = useCallback(() => {
    if (storageReady.current) return;
    storageReady.current = true;
    try {
      let tabId = sessionStorage.getItem(SESSION_KEY);
      if (!tabId) { tabId = crypto.randomUUID(); sessionStorage.setItem(SESSION_KEY, tabId); }
      storageKey.current = QUEUE_PREFIX + tabId;
      const stored = JSON.parse(localStorage.getItem(storageKey.current) ?? "[]") as unknown;
      if (Array.isArray(stored)) batches.current = stored.filter((item): item is Batch => !!item && typeof item.id === "string" && Number.isInteger(item.count) && item.count > 0 && item.count <= 20);
    } catch { if (active.current) setOffline(true); }
  }, []);

  const flush = useCallback(async () => {
    if (initializing.current || sending.current || !batches.current.length) return;
    const batch = batches.current[0];
    sending.current = batch.id;
    batch.sealed = true;
    render();
    try {
      const result = await requestJson<{ total: number }>("/api/celebration", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(batch) });
      if (!Number.isSafeInteger(result.total) || result.total < 0) throw new Error("invalid total");
      batches.current = batches.current.filter(item => item.id !== batch.id);
      savedTotal.current = result.total;
      if (active.current) setOffline(false);
      render();
    } catch { if (active.current) setOffline(true); }
    finally { sending.current = null; }
  }, [render]);

  useEffect(() => {
    active.current = true;
    const initialize = () => {
      initializeStorage();
      render();
      const params = new URLSearchParams();
      batches.current.filter(batch => batch.sealed).forEach(batch => params.append("pending", batch.id));
      requestJson<{ total: number; appliedIds: string[] }>(`/api/celebration?${params}`, { cache: "no-store" }).then(result => {
        if (!Number.isSafeInteger(result.total) || result.total < 0 || !Array.isArray(result.appliedIds)) throw new Error("invalid total");
        const applied = new Set(result.appliedIds);
        batches.current = batches.current.filter(batch => !batch.sealed || !applied.has(batch.id));
        savedTotal.current = result.total;
        render();
        if (active.current) setInitialStatus("ready");
      }).catch(() => { if (active.current) { setOffline(true); setInitialStatus("error"); } }).finally(() => { initializing.current = false; if (active.current) void flush(); });
    };
    const initialTimer = setTimeout(initialize, 0);
    const retryTimer = setInterval(() => { void flush(); }, 5000);
    const online = () => { void flush(); };
    window.addEventListener("online", online);
    return () => { active.current = false; window.removeEventListener("online", online); clearTimeout(initialTimer); clearInterval(retryTimer); if (timer.current) clearTimeout(timer.current); };
  }, [flush, initializeStorage, render]);

  const increment = useCallback(() => {
    initializeStorage();
    const last = batches.current.at(-1);
    if (last && !last.sealed && last.id !== sending.current && last.count < 20) last.count++;
    else batches.current.push({ id: crypto.randomUUID(), count: 1 });
    render();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { void flush(); }, 2000);
  }, [flush, initializeStorage, render]);
  return { count, increment, offline, initialStatus };
}
