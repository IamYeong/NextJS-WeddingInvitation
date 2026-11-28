# 관리자 로그인 설정

서버 환경변수 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_SESSION_SECRET`, `ADMIN_OAUTH_ORIGIN`과 관리자 식별값 `ADMIN_GOOGLE_SUB` 또는 `ADMIN_GOOGLE_EMAIL`을 설정한다. 관리자는 한 계정만 지정한다. 세션 비밀키는 무작위로 생성한 32자 이상의 값이어야 한다. 운영 환경의 인증 주소는 HTTPS를 사용한다. 로컬에서는 `http://localhost:3000`을 사용할 수 있다.

Google OAuth 웹 클라이언트의 승인된 리디렉션 URI에 `{ADMIN_OAUTH_ORIGIN}/api/admin/auth/callback`을 등록한다. 기존 하객 로그인과 별도의 쿠키를 사용한다. 관리자 화면과 모든 관리자 API는 `getAdminSession()`으로 세션을 확인해야 한다. Drive 접근 권한과 토큰 관리는 이 인증 기능의 범위에 포함되지 않는다.

## 이메일 대신 Google 고유 ID 사용

관리자 계정의 Google 사용자 고유 ID(`sub`)를 `ADMIN_GOOGLE_SUB`에 넣으면 이메일 대신 이 ID로 관리자를 확인한다. 이 값은 액세스 토큰이나 비밀번호가 아니다. Google 인증을 마친 후 Google의 사용자 정보 응답에서 읽은 `sub`와 서버 설정을 비교하며, 세션 쿠키에도 이메일을 담지 않는다. 세션 서명용 `ADMIN_SESSION_SECRET`은 여전히 필요하다.

기존 `ADMIN_GOOGLE_EMAIL` 설정은 호환성을 위해 유지된다. 두 값을 모두 설정하면 `ADMIN_GOOGLE_SUB`만 관리자 판정에 사용한다. ID 방식이 동작하는 것을 확인한 다음 이메일 환경변수를 삭제해도 된다. Google 공식 [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)에서 관리자 Google 계정으로 `openid` 범위를 승인하고 토큰을 교환한 뒤 `https://openidconnect.googleapis.com/v1/userinfo`를 요청하면 응답의 `sub`를 확인할 수 있다. 액세스 토큰이나 인증 코드를 다른 사람에게 전달하지 않는다.
