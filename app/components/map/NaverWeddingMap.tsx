"use client";

import { useEffect, useRef, useState } from "react";
import MapNavigation from "./MapNavigation";
import { naverWeddingMapStrings } from "@/app/content/strings";
import styles from "./NaverWeddingMap.module.css";

const { venue } = naverWeddingMapStrings;

type NaverMapApi = {
  LatLng: new (lat: number, lng: number) => object;
  Map: new (
    element: HTMLElement,
    options: Record<string, unknown>,
  ) => object;
  Marker: new (options: Record<string, unknown>) => object;
  InfoWindow: new (options: Record<string, unknown>) => {
    open: (map: object, marker: object) => void;
  };
  Position?: {
    TOP_RIGHT?: string;
  };
  Event?: {
    addListener: (
      target: object,
      eventName: string,
      listener: () => void,
    ) => void;
  };
};

declare global {
  interface Window {
    naver?: {
      maps?: NaverMapApi;
    };
  }
}

export default function NaverWeddingMap({ mapOnly = false }: { mapOnly?: boolean }) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const initializedRef = useRef(false);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let isMounted = true;

    const initializeMap = () => {
      if (!isMounted || initializedRef.current || !mapElementRef.current) {
        return;
      }

      const maps = window.naver?.maps;

      if (!maps) {
        setMapStatus("error");
        return;
      }

      const venuePosition = new maps.LatLng(venue.lat, venue.lng);
      const map = new maps.Map(mapElementRef.current, {
        center: venuePosition,
        zoom: 17,
        minZoom: 11,
        zoomControl: true,
        zoomControlOptions: {
          position: maps.Position?.TOP_RIGHT,
        },
      });
      const marker = new maps.Marker({
        map,
        position: venuePosition,
        title: venue.name,
      });
      const infoWindow = new maps.InfoWindow({
        content: `<div class="${styles.infoWindow}"><strong>${venue.name}</strong><span>${venue.address}</span></div>`,
      });

      infoWindow.open(map, marker);
      maps.Event?.addListener(marker, "click", () =>
        infoWindow.open(map, marker),
      );

      initializedRef.current = true;
      setMapStatus("ready");
    };

    if (window.naver?.maps) {
      initializeMap();
      return () => {
        isMounted = false;
      };
    }

    const existingScript = document.getElementById(
      naverWeddingMapStrings.mapScriptId,
    );

    if (existingScript) {
      existingScript.addEventListener("load", initializeMap);
      existingScript.addEventListener("error", () => setMapStatus("error"));

      return () => {
        isMounted = false;
        existingScript.removeEventListener("load", initializeMap);
      };
    }

    const script = document.createElement("script");
    script.id = naverWeddingMapStrings.mapScriptId;
    script.async = true;
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${naverWeddingMapStrings.naverMapKeyId}`;
    script.addEventListener("load", initializeMap);
    script.addEventListener("error", () => setMapStatus("error"));
    document.head.appendChild(script);

    return () => {
      isMounted = false;
      script.removeEventListener("load", initializeMap);
    };
  }, []);

  return (
    <section className={mapOnly ? styles.mapOnly : styles.section} aria-label={mapOnly ? "예식장 지도" : undefined} aria-labelledby={mapOnly ? undefined : "wedding-map-title"}>
      {!mapOnly && (
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{naverWeddingMapStrings.labels.section}</p>
        <h2 id="wedding-map-title">{venue.name}</h2>
        <p>{venue.address}</p>
        <details className={styles.locationDetails}>
          <summary>
            {naverWeddingMapStrings.labels.locationDetails}
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <dl className={styles.locationList}>
            <div><dt>도로명</dt><dd>{venue.roadAddress}<br />{venue.floors}</dd></div>
            <div><dt>지번</dt><dd>{venue.lotAddress}</dd></div>
            <div><dt>가까운 역</dt><dd>{venue.nearby}</dd></div>
            <div><dt>전화</dt><dd><a href={`tel:${venue.phone}`}>{venue.phone}</a></dd></div>
          </dl>
        </details>
      </div>
      )}

      <div className={styles.frame}>
        <div ref={mapElementRef} className={styles.canvas} />
        {mapStatus !== "ready" && (
          <div className={styles.status} role="status">
            {mapStatus === "loading"
              ? naverWeddingMapStrings.status.loading
              : naverWeddingMapStrings.status.error}
          </div>
        )}
      </div>

      {!mapOnly && <MapNavigation />}
    </section>
  );
}
