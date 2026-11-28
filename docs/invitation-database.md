# 청첩장 구성 저장소

`GOOGLE_SHEETS_ID`와 기존 서비스 계정 인증 설정을 사용하며 기본 저장소는 해당 스프레드시트의 `database` 탭이다. 서비스 계정에는 해당 스프레드시트의 읽기·쓰기 권한이 필요하다. 로컬 SQLite를 명시적으로 쓰려면 `INVITATION_STORAGE=sqlite`를 설정한다. Vercel에서는 SQLite를 사용할 수 없다.

`database`의 A–D는 섹션 테이블(`section_id`, `component`, `position`, `updated_at`), F–K는 미디어 테이블(`section_id`, `media_id`, `url`, `type`, `alt`, `position`)이다. E열은 구분을 위해 비운다. 각 테이블은 첫 행에 헤더, 2–1000행에 데이터를 저장한다. 한 섹션이 여러 미디어 행을 가질 수 있으며 `position`은 각 섹션 내부의 미디어 순서다. L열 이후는 건드리지 않는다.

앱은 기존 A–K 영역이 비어 있거나 예상한 헤더와 구분 열을 가진 경우에만 저장한다. 저장할 때 두 테이블을 한 번의 Sheets 값 갱신으로 교체하고 RAW 모드로 텍스트를 기록한다. 관리자 한 명이 동시에 여러 탭에서 적용하면 마지막 저장이 우선한다. 기존 데이터를 다른 저장소에서 옮기는 자동 마이그레이션은 제공하지 않는다.
