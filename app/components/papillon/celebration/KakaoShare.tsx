"use client";

import Script from "next/script";

type KakaoSdk = {
  init: (key: string) => void;
  isInitialized: () => boolean;
  Share: { sendDefault: (options: { objectType: "text"; text: string; link: { mobileWebUrl: string; webUrl: string } }) => void };
};
declare global { interface Window { Kakao?: KakaoSdk } }
const key = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

export default function KakaoShare({ onError }: { onError: (message: string) => void }) {
  function initialize() {
    if (!key || !window.Kakao || window.Kakao.isInitialized()) return;
    try { window.Kakao.init(key); }
    catch { onError("카카오톡 공유를 준비하지 못했어요."); }
  }
  function share() {
    if (!key || !window.Kakao?.isInitialized()) { onError("카카오톡 공유를 준비하고 있어요. 링크 복사를 이용해 주세요."); return; }
    try {
      const url = window.location.href;
      window.Kakao.Share.sendDefault({ objectType: "text", text: document.title, link: { mobileWebUrl: url, webUrl: url } });
      onError("");
    } catch { onError("카카오톡 공유를 열지 못했어요. 링크 복사를 이용해 주세요."); }
  }
  return <>
    {key && <Script src="https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js" integrity="sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj" crossOrigin="anonymous" strategy="afterInteractive" onReady={initialize} onError={() => onError("카카오톡 공유를 준비하지 못했어요.")} />}
    <button type="button" onClick={share}>카카오톡</button>
  </>;
}
