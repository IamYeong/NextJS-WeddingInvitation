"use client";

import { useState } from "react";
import { naverWeddingMapStrings } from "@/app/content/strings";
import NaverWeddingMap from "@/app/components/map/NaverWeddingMap";
import styles from "./Location.module.css";

const { venue } = naverWeddingMapStrings;
const query = encodeURIComponent(venue.name);
const links = [
  { label: "네이버 지도", href: `https://map.naver.com/p/search/${query}` },
  { label: "카카오맵", href: `https://map.kakao.com/link/to/${query},${venue.lat},${venue.lng}` },
  { label: "구글 지도", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}` },
];

export default function Location() {
  const [notice, setNotice] = useState("");
  async function copyAddress() {
    try { await navigator.clipboard.writeText(venue.address); setNotice("주소를 복사했어요."); }
    catch { setNotice("주소를 복사하지 못했어요."); }
  }
  return <section className={styles.section} aria-labelledby="papillon-location-title">
    <h2 id="papillon-location-title">Location</h2>
    <p className={styles.venue}>{venue.name} · {venue.floors}</p>
    <p className={styles.address}>{venue.address} <button type="button" onClick={copyAddress} aria-label="예식장 주소 복사">▣</button></p>
    <p className={styles.notice} role="status">{notice}</p>
    <div className={styles.map}><NaverWeddingMap mapOnly /></div>
    <nav className={styles.navigation} aria-label="지도에서 길찾기">{links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer">{link.label}</a>)}</nav>
    <div className={styles.directions}><h3>지하철</h3><p>{venue.nearby}</p><h3>주소</h3><p>{venue.roadAddress}</p></div>
  </section>;
}
