"use client";

import { useState } from "react";
import { naverWeddingMapStrings } from "@/app/content/strings";
import NaverWeddingMap from "@/app/components/map/NaverWeddingMap";
import copyIcon from "./assets/address-copy.webp";
import styles from "./Location.module.css";

const { venue } = naverWeddingMapStrings;
const query = encodeURIComponent(venue.name);
const buses = [
  { label: "일반버스", routes: "30, 31, 100, 331" },
  { label: "간선버스", routes: "302, 303, 320, 333, 350, 360, 343, 345, 422, N13, N37" },
  { label: "지선버스", routes: "3322, 3420" },
  { label: "직행버스", routes: "1009, 1112, 1117, 1650, 500-1, 500-1A, 3302, 4305, G2100, G6009" },
];
const links = [
  { label: "네이버 지도", href: `https://map.naver.com/p/search/${query}` },
  { label: "카카오맵", href: `https://map.kakao.com/link/to/${query},${venue.lat},${venue.lng}` },
  { label: "구글 지도", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}` },
];

export default function Location() {
  const [notice, setNotice] = useState("");
  async function copyAddress() {
    try { await navigator.clipboard.writeText("서울특별시 송파구 송파대로 155"); setNotice("주소를 복사했어요."); }
    catch { setNotice("주소를 복사하지 못했어요."); }
  }
  return <section className={styles.section} aria-labelledby="papillon-location-title">
    <h2 id="papillon-location-title">Location</h2>
    <p className={styles.venue}>더컨벤션 ︱ 송파문정</p>
    <p className={styles.address}>서울특별시 송파구 송파대로 155 <button type="button" onClick={copyAddress} aria-label="예식장 주소 복사"><img src={copyIcon.src} alt="" aria-hidden="true" /></button></p>
    <p className={styles.notice} role="status">{notice}</p>
    <div className={styles.map}><NaverWeddingMap mapOnly /></div>
    <nav className={styles.navigation} aria-label="지도에서 길찾기">{links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer">{link.label}</a>)}</nav>
    <div className={styles.directions}>
      <h3>지하철</h3><p>문정역 3번출구 도보 5분</p>
      <section className={styles.bus} aria-labelledby="location-bus-title">
        <h3 id="location-bus-title">버스</h3>
        <div className={styles.busList}>{buses.map(bus => <div className={styles.busRow} key={bus.label}>
          <strong>{bus.label}</strong><span>{bus.routes}</span>
        </div>)}</div>
      </section>
      <h3>주차</h3><p>더 컨벤션 송파문정 주차장 2시간 무료</p>
    </div>
  </section>;
}
