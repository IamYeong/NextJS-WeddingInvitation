export type TextField = { key: string; label: string; defaultValue: string; multiline?: boolean };

// Editable guest-facing content, grouped by section. Missing values retain the original design.
export const sectionTextFields: Record<string, TextField[]> = {
  cover: [
    { key: "groomEnglish", label: "신랑 영문 이름", defaultValue: "Jin Yeong" },
    { key: "brideEnglish", label: "신부 영문 이름", defaultValue: "Ji Soo" },
    { key: "date", label: "표지 날짜", defaultValue: "2027. 1. 2. SAT. 2:00 PM" },
    { key: "venue", label: "표지 예식장", defaultValue: "THE CONVENTION SONGPA MUNJEONG" },
  ],
  invitation: [
    { key: "title", label: "제목", defaultValue: "Invitation" },
    { key: "groomName", label: "신랑 이름", defaultValue: "진영" },
    { key: "brideName", label: "신부 이름", defaultValue: "지수" },
    { key: "message", label: "초대의 글", defaultValue: "좋은 날만이 아니라\n평범한 날도 함께하고 싶다는 마음으로\n결혼을 약속했어요.\n이제 앞으로의 일상을\n서로의 곁에서 천천히 만들어가려 합니다.\n저희의 새로운 시작에 함께해 주세요.", multiline: true },
    { key: "date", label: "예식 날짜 안내", defaultValue: "2027년 1월 2일 토요일 오후 2시" },
    { key: "venue", label: "예식장 안내", defaultValue: "송파문정 더 컨벤션" },
    { key: "contact", label: "연락 버튼", defaultValue: "축하 연락하기" },
    { key: "groomLabel", label: "신랑 프로필 표시", defaultValue: "Groom" },
    { key: "brideLabel", label: "신부 프로필 표시", defaultValue: "Bride" },
  ],
  letters: [
    { key: "title", label: "제목", defaultValue: "Letters" },
    { key: "groomTitle", label: "신랑 가족 제목", defaultValue: "GROOM" },
    { key: "brideTitle", label: "신부 가족 제목", defaultValue: "BRIDE" },
    { key: "groomMessage", label: "신랑 가족 편지", defaultValue: "사랑하는 아들 진영아!\n한 사람과 평생을 약속하고\n새로운 가정을 준비하는\n너를 보니 참 든든하고 대견하구나.\n앞으로 좋은 날도 어려운 날도\n함께 나누며 서로에게 힘이 되어주길 바란다.\n두 사람의 시작을 진심으로 축복한다!", multiline: true },
    { key: "brideMessage", label: "신부 가족 편지", defaultValue: "사랑하는 우리 딸, 지수야\n평생을 함께하고 싶은 사람을 만나\n새로운 출발을 앞두고 있구나.\n언제나 서로를 존중하며\n웃음이 머무는 가정을 만들어가길 바랄게.\n네가 걸어갈 앞날에 따뜻한\n행복이 오래 함께 하기를…", multiline: true },
  ],
  calendar: [
    { key: "title", label: "제목", defaultValue: "WEDDING DAY" },
    { key: "date", label: "예식일 (YYYY-MM-DD)", defaultValue: "2027-01-02" },
    { key: "countdown", label: "이름 아래 설명", defaultValue: "결혼식" },
  ],
  "photo-book": [
    { key: "title", label: "제목", defaultValue: "PHOTO BOOK" },
    { key: "empty", label: "사진이 없을 때 안내", defaultValue: "사진을 준비하고 있습니다." },
  ],
  location: [
    { key: "title", label: "제목", defaultValue: "Location" },
    { key: "venue", label: "예식장 표시 이름", defaultValue: "더컨벤션 ︱ 송파문정" },
    { key: "address", label: "예식장 표시 주소", defaultValue: "서울특별시 송파구 송파대로 155" },
    { key: "subwayTitle", label: "지하철 제목", defaultValue: "지하철" },
    { key: "busTitle", label: "버스 제목", defaultValue: "버스" },
    { key: "parkingTitle", label: "주차 제목", defaultValue: "주차" },
    { key: "subway", label: "지하철 안내", defaultValue: "문정역 3번출구 도보 5분", multiline: true },
    { key: "busGeneralLabel", label: "일반버스 분류명", defaultValue: "일반버스" },
    { key: "busTrunkLabel", label: "간선버스 분류명", defaultValue: "간선버스" },
    { key: "busBranchLabel", label: "지선버스 분류명", defaultValue: "지선버스" },
    { key: "busExpressLabel", label: "직행버스 분류명", defaultValue: "직행버스" },
    { key: "navNaver", label: "네이버 지도 버튼", defaultValue: "네이버 지도" },
    { key: "navKakao", label: "카카오맵 버튼", defaultValue: "카카오맵" },
    { key: "navGoogle", label: "구글 지도 버튼", defaultValue: "구글 지도" },
    { key: "busGeneral", label: "일반버스", defaultValue: "30, 31, 100, 331" },
    { key: "busTrunk", label: "간선버스", defaultValue: "302, 303, 320, 333, 350, 360, 343, 345, 422, N13, N37" },
    { key: "busBranch", label: "지선버스", defaultValue: "3322, 3420" },
    { key: "busExpress", label: "직행버스", defaultValue: "1009, 1112, 1117, 1650, 500-1, 500-1A, 3302, 4305, G2100, G6009" },
    { key: "parking", label: "주차 안내", defaultValue: "더 컨벤션 송파문정 주차장 2시간 무료", multiline: true },
  ],
  guestbook: [
    { key: "title", label: "제목", defaultValue: "Guest Book" },
    { key: "write", label: "방명록 작성 버튼", defaultValue: "축하 메시지 남기기" },
    { key: "login", label: "로그인 안내", defaultValue: "메시지를 남기려면 로그인해주세요." },
  ],
  information: [
    { key: "title", label: "제목", defaultValue: "Information" },
    { key: "trafficTitle", label: "교통 안내 제목", defaultValue: "교통 안내" },
    { key: "traffic", label: "교통 안내 내용", defaultValue: "교통이 혼잡할 수 있으므로\n대중교통을 이용을 권장드립니다.", multiline: true },
    { key: "shuttleTitle", label: "대절버스 제목", defaultValue: "대절버스 안내" },
    { key: "shuttleRoute", label: "대절버스 노선", defaultValue: "당진 ↔ 서울" },
    { key: "shuttlePlaceLabel", label: "탑승 장소 항목명", defaultValue: "탑승장소" },
    { key: "shuttleTimeLabel", label: "출발 시간 항목명", defaultValue: "출발시간" },
    { key: "shuttleVehicleLabel", label: "차량 번호 항목명", defaultValue: "차량번호" },
    { key: "shuttlePlace", label: "탑승 장소", defaultValue: "신평성결교회 앞" },
    { key: "shuttleTime", label: "출발 시간", defaultValue: "오전 10:00" },
    { key: "shuttleVehicle", label: "차량 번호", defaultValue: "12가 3456" },
    { key: "shuttleNote", label: "대절버스 안내 내용", defaultValue: "탑승하실 분들은 신부측에 연락 부탁드립니다.", multiline: true },
  ],
  accounts: [
    { key: "title", label: "제목", defaultValue: "Wedding Gift" },
    { key: "groomTitle", label: "신랑측 계좌 제목", defaultValue: "신랑측 계좌번호" },
    { key: "brideTitle", label: "신부측 계좌 제목", defaultValue: "신부측 계좌번호" },
    { key: "copy", label: "계좌 복사 버튼", defaultValue: "계좌 복사" },
  ],
  celebration: [
    { key: "title", label: "제목", defaultValue: "CELEBRATE!" },
    { key: "help", label: "축하 안내", defaultValue: "하트를 눌러 축하해 주세요" },
    { key: "copy", label: "링크 복사 버튼", defaultValue: "링크 복사" },
    { key: "share", label: "공유 버튼", defaultValue: "공유하기" },
  ],
};

export function sectionText(component: string, values: Record<string, string> | undefined, key: string): string {
  return values?.[key] ?? sectionTextFields[component]?.find(field => field.key === key)?.defaultValue ?? "";
}

export function isValidSectionText(component: string, value: unknown): value is Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const valid = new Set(sectionTextFields[component]?.map(field => field.key) ?? []);
  return Object.entries(value).every(([key, text]) => {
    if (!valid.has(key) || typeof text !== "string" || text.length > 4000) return false;
    if (component === "calendar" && key === "date") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
      const parsed = new Date(`${text}T00:00:00Z`);
      return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === text;
    }
    return true;
  });
}
