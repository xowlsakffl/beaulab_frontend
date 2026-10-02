import type { HospitalChatbotConsultationStatus } from "@/lib/hospital-chatbot/consultations";

/**
 * 상담 기록 조회 필터.
 *
 * 대기 목록과 같은 API를 다른 조건·정렬로 부른다. 대기 목록은 "지금 집을 것"을
 * 보고 기록은 "지난 것"을 본다(PRD ADM-S05).
 */
export type HospitalChatbotRecordFilters = {
  q?: string;
  mine?: boolean;
  closeReason?: string;
  /** Y-M-D. 서버는 그날 처음과 끝으로 넓혀서 본다. */
  from: string;
  to: string;
  status: HospitalChatbotConsultationStatus[];
  hospitalId: string;
  requester: string;
  consultationId: string;
  assignedStaffId: string;
};

/** 기록 화면의 기본 상태 묶음. 진행 중인 상담까지 보이면 기록이 아니다. */
export const DEFAULT_RECORD_STATUSES: HospitalChatbotConsultationStatus[] = ["ENDED", "CANCELED"];

export const RECORD_STATUS_OPTIONS: { value: HospitalChatbotConsultationStatus; label: string }[] = [
  { value: "ENDED", label: "종료" },
  { value: "CANCELED", label: "취소" },
  { value: "CONNECTED", label: "진행" },
  { value: "WAITING", label: "대기" },
];

export function emptyRecordFilters(from: string, to: string): HospitalChatbotRecordFilters {
  return {
    from,
    to,
    status: [...DEFAULT_RECORD_STATUSES],
    hospitalId: "",
    requester: "",
    consultationId: "",
    assignedStaffId: "",
  };
}

/**
 * 빈 값은 보내지 않는다.
 *
 * 빈 문자열을 넘기면 서버가 필터가 있는 것으로 읽는다. 문자열 "0"도 마찬가지다.
 * ID 칸은 숫자만 남기므로 0 한 글자를 쉽게 만들 수 있는데, 서버는 ID에 min:1을
 * 걸어 두어 422로 떨어진다. 목록이 비는 게 아니라 에러 화면이 뜬다.
 */
function omitEmpty(entries: Record<string, string | undefined>): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [key, value] of Object.entries(entries)) {
    if (value === undefined || value === "" || (key.endsWith("_id") && Number(value) === 0)) continue;
    result[key] = value;
  }

  return result;
}

/**
 * 목록 조회용 쿼리.
 *
 * 내보내기와 같은 함수를 쓴다. PRD가 "내보내기는 현재 필터 조건을 기준으로"라고
 * 못 박은 지점이라(ADM-S06), 둘이 갈라지면 화면과 파일이 달라진다.
 */
export function buildRecordQuery(filters: HospitalChatbotRecordFilters, page = 1) {
  return {
    ...omitEmpty({
      from: filters.from,
      q: filters.q?.trim() || undefined,
      mine: filters.mine ? "1" : undefined,
      close_reason: filters.closeReason || undefined,
      to: filters.to,
      hospital_id: filters.hospitalId.trim(),
      requester: filters.requester.trim(),
      consultation_id: filters.consultationId.trim(),
      assigned_staff_id: filters.assignedStaffId.trim(),
    }),
    // 상태를 비우면 서버가 "대기·진행"으로 되돌린다. 기록 화면에서는 항상 명시한다.
    status: (filters.status.length > 0 ? filters.status : DEFAULT_RECORD_STATUSES).join(","),
    sort: "recent",
    page,
  };
}

export function buildRecordExportPath(filters: HospitalChatbotRecordFilters): string {
  const query = buildRecordQuery(filters);
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    // page는 내보내기에 뜻이 없다. 조건에 맞는 전부를 받는다.
    if (key === "page") continue;
    params.set(key, String(value));
  }

  return `/hospital-chatbot/consultations/export?${params.toString()}`;
}

export function recordExportFileName(filters: HospitalChatbotRecordFilters): string {
  return `상담기록_${filters.from}_${filters.to}.csv`;
}

/**
 * 내보내기 전에 화면에서 막을 수 있는 것만 막는다.
 *
 * 건수 상한은 서버 설정값이라 여기서 알 수 없다. 서버가 몇 건인지 알려 주므로
 * 그 메시지를 그대로 보여 준다.
 */
export function validateRecordExport(filters: HospitalChatbotRecordFilters): string | null {
  if (filters.from === "" || filters.to === "") return "내보낼 기간을 먼저 선택해 주세요.";
  if (filters.from > filters.to) return "시작일이 종료일보다 늦습니다.";
  return null;
}

/**
 * 조건을 쿼리스트링으로 옮긴다.
 *
 * PRD ADM-S05가 "목록 조건을 유지한 채 상세로 이동했다가 돌아올 수 있어야 한다"고
 * 요구한다. state로만 들고 있으면 상세로 나갈 때 컴포넌트가 사라져 전부 날아간다.
 * 덤으로 조건이 담긴 URL을 그대로 공유할 수 있다.
 */
export function buildRecordQueryString(filters: HospitalChatbotRecordFilters, page: number): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(buildRecordQuery(filters, page))) {
    // 1페이지는 기본값이라 URL을 어지럽힐 이유가 없다.
    if (key === "page" && value === 1) continue;
    // sort는 이 화면에서 늘 recent다. 사용자가 고르는 값이 아니다.
    if (key === "sort") continue;
    params.set(key, String(value));
  }

  return params.toString();
}

/** 쿼리스트링에서 조건을 되살린다. 없는 값은 기본값으로 둔다. */
export function parseRecordTableState(
  params: URLSearchParams,
  fallback: HospitalChatbotRecordFilters,
): { filters: HospitalChatbotRecordFilters; page: number } {
  const allowed = new Set<HospitalChatbotConsultationStatus>(RECORD_STATUS_OPTIONS.map((option) => option.value));
  const status = (params.get("status") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value): value is HospitalChatbotConsultationStatus =>
      allowed.has(value as HospitalChatbotConsultationStatus),
    );

  const page = Number(params.get("page"));

  return {
    filters: {
      from: params.get("from") ?? fallback.from,
      to: params.get("to") ?? fallback.to,
      // 아는 값이 하나도 없으면 손대지 않은 것으로 본다. 빈 목록보다 낫다.
      status: status.length > 0 ? status : [...fallback.status],
      hospitalId: params.get("hospital_id") ?? "",
      requester: params.get("requester") ?? "",
      consultationId: params.get("consultation_id") ?? "",
      assignedStaffId: params.get("assigned_staff_id") ?? "",
    },
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}
