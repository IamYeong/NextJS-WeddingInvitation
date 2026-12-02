"use client";

import { useEffect, useState } from "react";
import styles from "./Calendar.module.css";

type Props = { year: number; month: number; day: number; groomName: string; brideName: string; title?: string; countdownLabel?: string };
const weekdays = ["S", "M", "T", "W", "T", "F", "S"];

function daysUntil(year: number, month: number, day: number) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => Number(parts.find(item => item.type === type)?.value);
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(part("year"), part("month") - 1, part("day"))) / 86400000);
}

export default function Calendar({ year, month, day, groomName, brideName, title = "WEDDING DAY", countdownLabel = "결혼식" }: Props) {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setRemaining(daysUntil(year, month, day));
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, [year, month, day]);
  const offset = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
    const value = index - offset + 1;
    return value > 0 && value <= count ? value : null;
  });
  return <section className={styles.calendar} aria-labelledby="papillon-calendar-title">
    <h2 id="papillon-calendar-title">{title}</h2>
    <p className={styles.month}>{month}</p>
    <table className={styles.grid} aria-label={`${year}년 ${month}월 예식 달력`}>
      <thead><tr>{weekdays.map((label, index) => <th key={index} scope="col">{label}</th>)}</tr></thead>
      <tbody>{Array.from({ length: cells.length / 7 }, (_, week) => <tr key={week}>
        {cells.slice(week * 7, week * 7 + 7).map((date, index) => <td key={index}>
          {date && <span className={date === day ? styles.selected : undefined} aria-current={date === day ? "date" : undefined} aria-label={date === day ? `${date}일, 결혼식` : undefined}>{date}</span>}
        </td>)}
      </tr>)}</tbody>
    </table>
    <p className={styles.countdown}>{groomName} ♥ {brideName} {countdownLabel}<br />
      <strong>{remaining === null ? "" : remaining > 0 ? `D-${remaining}` : remaining === 0 ? "D-DAY" : `D+${-remaining}`}</strong>
    </p>
  </section>;
}
