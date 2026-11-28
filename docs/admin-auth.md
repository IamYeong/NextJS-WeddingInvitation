# 관리자 로그인 설정

서버 환경변수 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_GOOGLE_EMAIL`, `ADMIN_SESSION_SECRET`, `ADMIN_OAUTH_ORIGIN`을 설정한다. 관리자 이메일은 하나만 지정한다. 세션 비밀키는 무작위로 생성한 32자 이상의 값이어야 한다. 운영 환경의 인증 주소는 HTTPS를 사용한다. 로컬에서는 `http://localhost:3000`을 사용할 수 있다.

Google OAuth 웹 클라이언트의 승인된 리디렉션 URI에 `{ADMIN_OAUTH_ORIGIN}/api/admin/auth/callback`을 등록한다. 기존 하객 로그인과 별도의 쿠키를 사용한다. 관리자 화면과 모든 관리자 API는 `getAdminSession()`으로 세션을 확인해야 한다. Drive 접근 권한과 토큰 관리는 이 인증 기능의 범위에 포함되지 않는다.
