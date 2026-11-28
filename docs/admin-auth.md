# 관리자 로그인 설정

서버 환경변수 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_GOOGLE_EMAIL`을 설정한다. 관리자 이메일은 하나만 지정한다. 별도의 `ADMIN_SESSION_SECRET` 설정은 필요 없다. 서버는 Google 클라이언트 보안 비밀번호에서 관리자 세션 전용 서명 키를 도출하며 원래 비밀번호를 쿠키에 담지 않는다. Google 클라이언트 보안 비밀번호가 바뀌면 기존 관리자 세션은 만료되므로 다시 로그인해야 한다. 기존 방식의 세션도 이 변경 후 다시 로그인해야 한다.

`GOOGLE_CLIENT_SECRET`에는 Google에서 발급한 실제 무작위 보안 비밀번호를 넣는다. 짧은 오입력을 막기 위해 최소 16자가 필요하지만, 길이 검사만으로 무작위성을 보장하지는 않는다.

운영 Vercel에서는 `ADMIN_OAUTH_ORIGIN`을 사용하지 않고 Vercel의 프로젝트 운영 도메인을 사용한다. Google OAuth 웹 클라이언트의 승인된 리디렉션 URI에 해당 운영 도메인의 `/api/admin/auth/callback` 주소를 등록한다. Vercel 시스템 환경변수 노출이 꺼져 있으면 운영 주소를 읽지 못하며, 로컬·미리보기 환경에서는 `ADMIN_OAUTH_ORIGIN`을 직접 설정한다. 기존 하객 로그인과 별도의 쿠키를 사용한다. 관리자 화면과 모든 관리자 API는 `getAdminSession()`으로 세션을 확인해야 한다. Drive 접근 권한과 토큰 관리는 이 인증 기능의 범위에 포함되지 않는다.
