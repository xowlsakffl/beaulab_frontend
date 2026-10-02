import type { DateRange } from "react-day-picker";

import { formatLocalDate } from "@/lib/common/date-range-filter";
import { buildRecordQuery, type HospitalChatbotRecordFilters } from "@/lib/hospital-chatbot/consultation-records";
import type { HospitalChatbotConsultationStatus } from "@/lib/hospital-chatbot/consultations";

/**
 * 상담 관리 화면의 상태.
 *
 * 왼쪽 목록과 오른쪽 대화가 한 화면에 있다. 어느 탭을 보고 있었는지, 무엇을 걸었는지,
 * 어느 상담을 열어 두었는지가 전부 URL에 실린다. 새로고침하거나 뒤로 돌아와도 같은
 * 자리로 와야 하고, 상담 하나를 가리키는 링크를 그대로 건넬 수 있어야 한다.
 */

export type HospitalChatbotManageTabKey = "waiting" | "connected" | "ended" | "canceled" | "all";

export type HospitalChatbotManageTab = {
  key: HospitalChatbotManageTabKey;
  label: string;
  statuses: HospitalChatbotConsultationStatus[];
  /** 대기 목록은 오래 기다린 순, 지난 상담은 최근 순으로 본다. 서버가 아는 두 정렬이다. */
  sort: "manage";
};

export const MANAGE_TABS: HospitalChatbotManageTab[] = [
  { key: "all", label: "전체", statuses: ["WAITING", "CONNECTED", "ENDED", "CANCELED"], sort: "manage" },
  { key: "waiting", label: "대기", statuses: ["WAITING"], sort: "manage" },
  { key: "connected", label: "상담 중", statuses: ["CONNECTED"], sort: "manage" },
  { key: "ended", label: "종료", statuses: ["ENDED"], sort: "manage" },
  { key: "canceled", label: "취소", statuses: ["CANCELED"], sort: "manage" },
];

/** 상태는 탭이 정한다. 필터 폼에서 다시 고르게 하면 두 곳이 서로 다투게 된다. */
export type HospitalChatbotManageFilters = Omit<HospitalChatbotRecordFilters, "status">;

export type HospitalChatbotManageState = {
  tab: HospitalChatbotManageTabKey;
  filters: HospitalChatbotManageFilters;
  page: number;
  /** 오른쪽에 열어 둔 상담. 없으면 안내만 보인다. */
  selectedId: number | null;
};

export function manageTab(key: HospitalChatbotManageTabKey): HospitalChatbotManageTab {
  return MANAGE_TABS.find((tab) => tab.key === key) ?? MANAGE_TABS[0];
}

/** 이 상태의 상담이 보이는 가장 좁은 탭. 링크로 들어온 상담을 목록에서도 찾을 수 있게 한다. */
export function manageTabForStatus(status: HospitalChatbotConsultationStatus): HospitalChatbotManageTabKey {
  return MANAGE_TABS.find((tab) => tab.key !== "all" && tab.statuses.includes(status))?.key ?? "all";
}

export function emptyManageFilters(): HospitalChatbotManageFilters {
  return {
    from: "",
    to: "",
    hospitalId: "",
    requester: "",
    consultationId: "",
    assignedStaffId: "",
    q: "",
    mine: false,
    closeReason: "",
  };
}

/** 모든 범위는 요청 기간 제한 없이 시작한다. */
export function defaultManageFilters(): HospitalChatbotManageFilters {
  return emptyManageFilters();
}

export function rangeToManageFilters(
  range: DateRange | undefined,
  base: HospitalChatbotManageFilters,
): HospitalChatbotManageFilters {
  return {
    ...base,
    from: range?.from ? formatLocalDate(range.from) : "",
    // 시작일만 고르고 닫으면 그 하루를 본다. to를 비우면 서버가 기간 없는 조회로 읽는다.
    to: range?.to ? formatLocalDate(range.to) : range?.from ? formatLocalDate(range.from) : "",
  };
}

/** Y-M-D 문자열을 달력이 쓰는 Date 범위로 되돌린다. */
export function manageFiltersToRange(filters: HospitalChatbotManageFilters): DateRange | undefined {
  if (filters.from === "") return undefined;
  const from = new Date(`${filters.from}T00:00:00`);
  const to = filters.to === "" ? from : new Date(`${filters.to}T00:00:00`);
  return Number.isNaN(from.getTime()) ? undefined : { from, to };
}

/** 내보내기와 같은 조건 함수를 쓴다. 화면 목록과 받은 파일이 달라지면 안 된다(ADM-S06). */
export function toRecordFilters(
  state: Pick<HospitalChatbotManageState, "tab" | "filters">,
): HospitalChatbotRecordFilters {
  return { ...state.filters, status: [...manageTab(state.tab).statuses] };
}

export function buildManageQuery(state: HospitalChatbotManageState) {
  return {
    ...buildRecordQuery(toRecordFilters(state), state.page),
    sort: manageTab(state.tab).sort,
  };
}

/**
 * URL에 실을 것만 고른다.
 *
 * 기본값은 적지 않는다. 첫 탭·1페이지·빈 조건이 URL을 어지럽히면 공유한 링크가
 * 길어지고, 뒤로가기 이력에 같은 화면이 여러 개 쌓인다.
 */
export function buildManageQueryString(state: HospitalChatbotManageState): string {
  const params = new URLSearchParams();

  if (state.tab !== MANAGE_TABS[0].key) params.set("tab", state.tab);

  const entries: [string, string][] = [
    ["q", state.filters.q ?? ""],
    ["mine", state.filters.mine ? "1" : ""],
    ["close_reason", state.filters.closeReason ?? ""],
    ["from", state.filters.from],
    ["to", state.filters.to],
    ["hospital_id", state.filters.hospitalId],
    ["requester", state.filters.requester],
    ["consultation_id", state.filters.consultationId],
    ["assigned_staff_id", state.filters.assignedStaffId],
  ];

  for (const [key, value] of entries) {
    const trimmed = value.trim();
    if (trimmed !== "" && !(key.endsWith("_id") && Number(trimmed) === 0)) params.set(key, trimmed);
  }

  if (state.page > 1) params.set("page", String(state.page));
  if (state.selectedId !== null) params.set("id", String(state.selectedId));

  return params.toString();
}

function isTabKey(value: string | null): value is HospitalChatbotManageTabKey {
  return MANAGE_TABS.some((tab) => tab.key === value);
}

/** 쿼리스트링에서 화면 상태를 되살린다. 모르는 값은 기본값으로 둔다. */
export function parseManageState(params: URLSearchParams): HospitalChatbotManageState {
  const tabParam = params.get("tab");
  const tab: HospitalChatbotManageTabKey = isTabKey(tabParam) ? tabParam : MANAGE_TABS[0].key;
  const fallback = defaultManageFilters();

  const page = Number(params.get("page"));
  const id = Number(params.get("id"));

  return {
    tab,
    filters: {
      q: params.get("q") ?? "",
      mine: params.get("mine") === "1",
      closeReason: "",
      from: params.get("from") ?? fallback.from,
      to: params.get("to") ?? fallback.to,
      hospitalId: params.get("hospital_id") ?? "",
      requester: params.get("requester") ?? "",
      consultationId: params.get("consultation_id") ?? "",
      assignedStaffId: params.get("assigned_staff_id") ?? "",
    },
    page: Number.isInteger(page) && page > 0 ? page : 1,
    selectedId: Number.isInteger(id) && id > 0 ? id : null,
  };
}

/** 상담 하나를 가리키는 주소. 옛 상세 주소(`/consultations/{id}`)가 여기로 온다. */
export function manageConsultationPath(consultationId: number): string {
  return `/hospital-chatbot/consultations?id=${consultationId}`;
}
