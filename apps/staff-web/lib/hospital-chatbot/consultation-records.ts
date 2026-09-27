import type { HospitalChatbotConsultationStatus } from "@/lib/hospital-chatbot/consultations";

/**
 * 상담 기록 조회 필터.
 *
 * 대기 목록과 같은 API를 다른 조건·정렬로 부른다. 대기 목록은 "지금 집을 것"을
 * 보고 기록은 "지난 것"을 본다(PRD ADM-S05).
 */
export type HospitalChatbotRecordFilters = {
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
    status: DEFAULT_RECORD_STATUSES,
    hospitalId: "",
    requester: "",
    consultationId: "",
    assignedStaffId: "",
  };
}

/** 빈 값은 보내지 않는다. 빈 문자열을 넘기면 서버가 필터가 있는 것으로 읽는다. */
function omitEmpty(entries: Record<string, string | number | undefined>): Record<string, string | number> {
  const result: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(entries)) {
    if (value === undefined || value === "" || value === 0) continue;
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
