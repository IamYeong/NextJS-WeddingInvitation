# 카카오톡 공유 설정

카카오 JavaScript SDK의 공개 JavaScript 키를 `NEXT_PUBLIC_KAKAO_JS_KEY`에 설정한다. 키와 별도로 카카오 앱 설정에서 JavaScript SDK 도메인과 메시지 링크에 사용할 웹 도메인을 등록한다. 기존 `KAKAO_CLIENT_SECRET`이나 서버 REST 인증정보를 브라우저에 노출하지 않는다. 빌드 시 키가 없으면 버튼은 링크 복사를 안내한다.

공식 설정 안내: https://developers.kakao.com/docs/ko/tutorial/js-share
