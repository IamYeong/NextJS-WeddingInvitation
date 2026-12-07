"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { naverWeddingMapStrings } from "@/app/content/strings";
import styles from "./InvitationLoading.module.css";
import Handwriting from "./Handwriting";
import { useCoverVariant } from "@/app/components/papillon/introduction/CoverVariant";

const MAX_WAIT_MS = 15000;

function waitForComponents(root: HTMLElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(check);
    const timer = window.setTimeout(() => finish(new Error("초기 정보를 불러오는 시간이 초과됐습니다.")), MAX_WAIT_MS);
    function finish(error?: Error) { observer.disconnect(); clearTimeout(timer); error ? reject(error) : resolve(); }
    function check() {
      const states = [...root.querySelectorAll<HTMLElement>("[data-initial-status]")].map(element => element.dataset.initialStatus);
      const map = root.querySelector('[aria-label="예식장 지도"] [role="status"]');
      const mapText = map?.textContent?.trim();
      if (states.includes("error") || (mapText && mapText !== naverWeddingMapStrings.status.loading)) return finish(new Error("일부 정보를 불러오지 못했습니다."));
      if (!states.includes("loading") && !map) finish();
    }
    observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    check();
  });
}

function waitForImage(image: HTMLImageElement): Promise<void> {
  image.loading = "eager";
  return image.decode().then(() => { if (!image.naturalWidth) throw new Error("이미지를 불러오지 못했습니다."); });
}

function waitForVideo(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = () => { clean(); resolve(); };
    const failed = () => { clean(); reject(new Error("영상을 불러오지 못했습니다.")); };
    const clean = () => { video.removeEventListener("loadeddata", done); video.removeEventListener("error", failed); };
    video.addEventListener("loadeddata", done, { once: true });
    video.addEventListener("error", failed, { once: true });
    video.preload = "auto";
    if (video.error) failed();
  });
}

async function loadInitialResources(root: HTMLElement, images: string[]): Promise<void> {
  await waitForComponents(root);
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  const currentImages = [...root.querySelectorAll<HTMLImageElement>("img")];
  const rendered = new Set(currentImages.map(image => image.getAttribute("src")));
  const remaining = [...new Set(images)].filter(src => src && !rendered.has(src)).map(src => { const image = new Image(); image.src = src; return image; });
  const backgrounds = new Set<string>();
  for (const element of root.querySelectorAll<HTMLElement>("*")) {
    const image = getComputedStyle(element).backgroundImage;
    for (const match of image.matchAll(/url\(["']?(.*?)["']?\)/g)) backgrounds.add(match[1]);
  }
  const backgroundImages = [...backgrounds].map(src => { const image = new Image(); image.src = src; return image; });
  await Promise.all([
    ...currentImages.map(waitForImage),
    ...remaining.map(waitForImage),
    ...backgroundImages.map(waitForImage),
    ...[...root.querySelectorAll<HTMLVideoElement>("video")].map(waitForVideo),
    document.fonts.load('400 14px PapillonP22'),
    document.fonts.load('700 14px PapillonP22'),
    document.fonts.ready,
  ]);
}

export default function InvitationLoading({ images, children, writingDurationMs }: { images: string[]; children: ReactNode; writingDurationMs?: number }) {
  const variant = useCoverVariant();
  const content = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  useLayoutEffect(() => {
    if (status === "ready") return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const previousOverscrollBehavior = root.style.overscrollBehavior;
    root.style.overflow = "hidden";
    root.style.overscrollBehavior = "none";
    const element = overlay.current;
    const preventTouchScroll = (event: TouchEvent) => event.preventDefault();
    element?.addEventListener("touchmove", preventTouchScroll, { passive: false });
    return () => {
      root.style.overflow = previousOverflow;
      root.style.overscrollBehavior = previousOverscrollBehavior;
      element?.removeEventListener("touchmove", preventTouchScroll);
    };
  }, [status]);
  useEffect(() => {
    let cancelled = false;
    const root = content.current;
    if (!root) return;
    let timeoutId: ReturnType<typeof setTimeout>;
    let previewDelayId: ReturnType<typeof setTimeout> | undefined;
    const previewDelay = variant && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? new Promise<void>(resolve => { previewDelayId = setTimeout(resolve, 7500); }) : Promise.resolve();
    const timeout = new Promise<never>((_, reject) => { timeoutId = setTimeout(() => reject(new Error("시간 초과")), MAX_WAIT_MS); });
    Promise.race([Promise.all([loadInitialResources(root, images), previewDelay]), timeout]).then(() => {
      if (!cancelled) setStatus("ready");
    }).catch(() => { if (!cancelled) setStatus("error"); }).finally(() => clearTimeout(timeoutId));
    return () => { cancelled = true; clearTimeout(timeoutId); clearTimeout(previewDelayId); };
  }, [images, variant]);
  return <>
    <div className={styles.screenReaderStatus} role="status" aria-live="polite">{status === "loading" ? "청첩장을 불러오는 중입니다." : status === "ready" ? "청첩장 로딩이 완료되었습니다." : ""}</div>
    <div ref={content} className={status === "ready" ? undefined : styles.hidden} inert={status !== "ready"} aria-hidden={status !== "ready"}>{children}</div>
    {status !== "ready" && <div ref={overlay} data-invitation-loading="" className={styles.overlay} role={status === "error" ? "alert" : undefined}>
      {status === "error" ? <><p>일부 사진이나 정보를 불러오지 못했어요.</p><button type="button" onClick={() => window.location.reload()}>다시 시도</button><button type="button" onClick={() => setStatus("ready")}>불러온 내용 보기</button></> : <div className={styles.loadingScene} aria-hidden="true"><div className={styles.envelope}><Handwriting durationMs={writingDurationMs} /><span className={styles.loadingDots}><span /><span /><span /></span></div></div>}
    </div>}
  </>;
}
