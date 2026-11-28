"use client";

import { useId, useState } from "react";
import { naverWeddingMapStrings } from "@/app/content/strings";
import styles from "./NaverWeddingMap.module.css";

const { venue } = naverWeddingMapStrings;

function encode(value: string) {
  return encodeURIComponent(value);
}

function getNaverNavigationUrl() {
  const query = `dlat=${venue.lat}&dlng=${venue.lng}&dname=${encode(
    venue.name,
  )}&appname=${encode(naverWeddingMapStrings.appName)}`;

  return `nmap://navigation?${query}`;
}

function getNaverAndroidIntentUrl() {
  const query = `dlat=${venue.lat}&dlng=${venue.lng}&dname=${encode(
    venue.name,
  )}&appname=${encode(naverWeddingMapStrings.appName)}`;

  return `intent://navigation?${query}#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap;end`;
}

function getKakaoRouteUrl() {
  return `https://map.kakao.com/link/to/${encode(venue.name)},${venue.lat},${venue.lng}`;
}

function getTmapRouteUrl() {
  const query = `goalname=${encode(venue.name)}&goalx=${venue.lng}&goaly=${venue.lat}`;

  return `tmap://route?${query}`;
}

function getTmapAndroidIntentUrl() {
  const query = `goalname=${encode(venue.name)}&goalx=${venue.lng}&goaly=${venue.lat}`;

  return `intent://route?${query}#Intent;scheme=tmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=${naverWeddingMapStrings.stores.tmapAndroidPackage};end`;
}

function openNaverNavigation() {
  const userAgent = navigator.userAgent.toLowerCase();

  if (userAgent.includes("android")) {
    window.location.href = getNaverAndroidIntentUrl();
    return;
  }

  if (/iphone|ipad|ipod/.test(userAgent)) {
    window.location.href = getNaverNavigationUrl();
    window.setTimeout(() => {
      window.location.href = naverWeddingMapStrings.stores.naverIos;
    }, 1200);
    return;
  }

  window.open(`https://map.naver.com/p/search/${encode(venue.name)}`, "_blank");
}

function openTmapNavigation() {
  const userAgent = navigator.userAgent.toLowerCase();
  const isAndroid = userAgent.includes("android");
  const isIos = /iphone|ipad|ipod/.test(userAgent);

  if (!isAndroid && !isIos) {
    window.alert(naverWeddingMapStrings.alerts.tmapMobileOnly);
    return;
  }

  const storeUrl = isAndroid
    ? naverWeddingMapStrings.stores.tmapAndroid
    : naverWeddingMapStrings.stores.tmapIos;
  const cleanupHandlers: Array<() => void> = [];

  const fallbackTimer = window.setTimeout(() => {
    cleanupHandlers.forEach((cleanup) => cleanup());

    if (
      document.visibilityState === "visible" &&
      window.confirm(naverWeddingMapStrings.alerts.tmapInstallConfirm)
    ) {
      window.location.href = storeUrl;
    }
  }, 1400);

  const cancelFallback = () => {
    window.clearTimeout(fallbackTimer);
    cleanupHandlers.forEach((cleanup) => cleanup());
  };
  const cancelOnHidden = () => {
    if (document.visibilityState === "hidden") {
      cancelFallback();
    }
  };

  window.addEventListener("pagehide", cancelFallback, { once: true });
  document.addEventListener("visibilitychange", cancelOnHidden);
  cleanupHandlers.push(
    () => window.removeEventListener("pagehide", cancelFallback),
    () => document.removeEventListener("visibilitychange", cancelOnHidden),
  );

  window.location.href = isAndroid
    ? getTmapAndroidIntentUrl()
    : getTmapRouteUrl();
}

export default function MapNavigation() {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const navigationId = useId();
  return (
<div className={styles.navigation}>
  <button
    type="button"
    className={styles.navigationToggle}
    aria-label={navigationOpen ? naverWeddingMapStrings.labels.navigationClose : naverWeddingMapStrings.labels.navigationToggle}
    title={naverWeddingMapStrings.labels.navigationToggle}
    aria-expanded={navigationOpen}
    aria-controls={navigationId}
    onClick={() => setNavigationOpen((open) => !open)}
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
      <path d="M9 3v15M15 6v15" />
    </svg>
  </button>
  <div id={navigationId} className={styles.navigationPanel} hidden={!navigationOpen}>
    <div className={styles.actions} role="group" aria-label={naverWeddingMapStrings.labels.actions}>
      <button type="button" onClick={openNaverNavigation} aria-label={naverWeddingMapStrings.buttons.naver} title={naverWeddingMapStrings.buttons.naver}>
        {naverWeddingMapStrings.buttons.naver}
      </button>
      <a href={getKakaoRouteUrl()} target="_blank" rel="noreferrer" aria-label={naverWeddingMapStrings.buttons.kakao} title={naverWeddingMapStrings.buttons.kakao}>
        {naverWeddingMapStrings.buttons.kakao}
      </a>
      <button type="button" onClick={openTmapNavigation} aria-label={naverWeddingMapStrings.buttons.tmap} title={naverWeddingMapStrings.buttons.tmap}>
        {naverWeddingMapStrings.buttons.tmap}
      </button>
    </div>
  </div>
</div>
  );
}
