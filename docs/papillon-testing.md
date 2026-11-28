# Papillon 브라우저 회귀 검사

`npm ci` 후 `npx playwright install chromium`, `npm run build`, `npm run test:e2e` 순서로 실행한다. 설치된 Chromium을 지정하려면 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`를 설정한다. 테스트는 임시 SQLite와 테스트 관리자 세션을 사용하고 외부 브라우저 요청을 차단한다. 실제 Google 계정, 운영 Sheets, 방명록이나 Drive 파일은 건드리지 않는다.

검사는 원본에서 추출한 주요 자산 해시, 손글씨 표시와 전환, 스크롤 봉투 위치, 달력 색상, 포토북 선택·확대, 하트 값 유지, PC 너비, 지도 주소 복사, 가짜 계좌 펼침, 가짜 방명록 페이지 이동과 관리자 URL·순서 적용을 다룬다. 이 검사는 원본 HTML과 픽셀을 자동 비교하지 않으며 실제 모바일 기기, 음악·영상 재생, 지도, Google 로그인·Sheets·Drive 연동을 대체하지 않는다.
