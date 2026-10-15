import type { DateRange } from "react-day-picker";

import { PASTEL_CHART_COLORS, BRAND_CHART_HEAT_STEPS } from "@/lib/common/chart-colors";
import { buildPresetDateRange, formatLocalDate, parseDateParam } from "@/lib/common/date-range-filter";

/**
 * 챗봇 통계(통계 PRD §8·§9·§12.2).
 *
 * 서버가 한 호출로 화면 전체를 준다. 여기서는 그 응답을 화면이 쓰는 모양으로 바꾸고,
 * 기간을 URL과 오가게 하고, 초·비율을 사람이 읽는 글로 바꾼다.
 */

export type ChatbotStatisticsSeconds = { median: number | null; p90: number | null; sample: number };

export type ChatbotStatisticsOverview = {
  period: { from: string; to: string };
  summary: {
    requested: number;
    requestedPrevious: number;
    connected: number;
    timedOut: number;
    userCanceled: number;
    active: number;
    waitingSeconds: ChatbotStatisticsSeconds;
    firstResponseSeconds: ChatbotStatisticsSeconds;
    consultationSeconds: ChatbotStatisticsSeconds;
  };
  live: { waiting: number; longestWaitingSeconds: number | null; checkedAt: string };
  funnel: { collectedSince: string | null; opened: number; qnaViewed: number; requested: number };
  daily: ChatbotStatisticsDailyItem[];
  heatmap: ChatbotStatisticsHeatCell[];
  topContextQnas: ChatbotStatisticsQnaRow[];
  requestedWithoutContext: number;
  topViewedQnas: ChatbotStatisticsQnaRow[];
  topHospitals: ChatbotStatisticsHospitalRow[];
};

export type ChatbotStatisticsDailyItem = {
  date: string;
  ended: number;
  timedOut: number;
  userCanceled: number;
  active: number;
};

export type ChatbotStatisticsHeatCell = { dow: number; hour: number; count: number };

export type ChatbotStatisticsQnaRow = {
  qnaId: number;
  question: string;
  requested: number;
  viewed: number;
  deleted: boolean;
};

export type ChatbotStatisticsHospitalRow = {
  hospitalId: number;
  name: string;
  requested: number;
  connected: number;
  opened: number;
  qnaViewed: number;
};

type SecondsApi = { median?: number | null; p90?: number | null; sample?: number };

export type ChatbotStatisticsOverviewApiData = {
  period?: { from?: string; to?: string };
  summary?: {
    requested?: number;
    requested_previous?: number;
    connected?: number;
    timed_out?: number;
    user_canceled?: number;
    active?: number;
    waiting_seconds?: SecondsApi;
    first_response_seconds?: SecondsApi;
    consultation_seconds?: SecondsApi;
  };
  live?: { waiting?: number; longest_waiting_seconds?: number | null; checked_at?: string };
  funnel?: { collected_since?: string | null; opened?: number; qna_viewed?: number; requested?: number };
  daily?: Array<{ date?: string; ended?: number; timed_out?: number; user_canceled?: number; active?: number }>;
  heatmap?: Array<{ dow?: number; hour?: number; count?: number }>;
  top_context_qnas?: Array<{
    qna_id?: number;
    question?: string;
    requested?: number;
    viewed?: number;
    deleted?: boolean;
  }>;
  requested_without_context?: number;
  top_viewed_qnas?: Array<{
    qna_id?: number;
    question?: string;
    viewed?: number;
    requested?: number;
    deleted?: boolean;
  }>;
  top_hospitals?: Array<{
    hospital_id?: number;
    name?: string;
    requested?: number;
    connected?: number;
    opened?: number;
    qna_viewed?: number;
  }>;
};

/** 일별 상담 결과를 공통 파스텔 색상으로 구분한다. */
export const CHATBOT_STATISTICS_SEGMENTS = [
  { key: "ended", label: "종료", color: PASTEL_CHART_COLORS.rose },
  { key: "timedOut", label: "대기 초과", color: PASTEL_CHART_COLORS.peach },
  { key: "userCanceled", label: "사용자 취소", color: PASTEL_CHART_COLORS.apricot },
  { key: "active", label: "진행 중", color: PASTEL_CHART_COLORS.lemon },
] as const satisfies ReadonlyArray<{
  key: keyof Omit<ChatbotStatisticsDailyItem, "date">;
  label: string;
  color: string;
}>;

/** 히트맵 한 색 5단계. 연할수록 적다. */
export const CHATBOT_STATISTICS_HEAT_STEPS = BRAND_CHART_HEAT_STEPS;

export const CHATBOT_STATISTICS_DEFAULT_DAYS = 30;

export const CHATBOT_STATISTICS_MAX_DAYS = 366;

function count(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : 0;
}

function nullableCount(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : null;
}

function seconds(value?: SecondsApi): ChatbotStatisticsSeconds {
  return { median: nullableCount(value?.median), p90: nullableCount(value?.p90), sample: count(value?.sample) };
}

export function normalizeChatbotStatisticsLive(
  data: ChatbotStatisticsOverviewApiData["live"],
): ChatbotStatisticsOverview["live"] {
  return {
    waiting: count(data?.waiting),
    longestWaitingSeconds: nullableCount(data?.longest_waiting_seconds),
    checkedAt: data?.checked_at ?? "",
  };
}

export function normalizeChatbotStatisticsOverview(data: ChatbotStatisticsOverviewApiData): ChatbotStatisticsOverview {
  return {
    period: { from: data.period?.from ?? "", to: data.period?.to ?? "" },
    summary: {
      requested: count(data.summary?.requested),
      requestedPrevious: count(data.summary?.requested_previous),
      connected: count(data.summary?.connected),
      timedOut: count(data.summary?.timed_out),
      userCanceled: count(data.summary?.user_canceled),
      active: count(data.summary?.active),
      waitingSeconds: seconds(data.summary?.waiting_seconds),
      firstResponseSeconds: seconds(data.summary?.first_response_seconds),
      consultationSeconds: seconds(data.summary?.consultation_seconds),
    },
    live: normalizeChatbotStatisticsLive(data.live),
    funnel: {
      collectedSince: data.funnel?.collected_since ?? null,
      opened: count(data.funnel?.opened),
      qnaViewed: count(data.funnel?.qna_viewed),
      requested: count(data.funnel?.requested),
    },
    daily: (data.daily ?? []).map((item) => ({
      date: item.date ?? "",
      ended: count(item.ended),
      timedOut: count(item.timed_out),
      userCanceled: count(item.user_canceled),
      active: count(item.active),
    })),
    heatmap: (data.heatmap ?? []).map((cell) => ({
      dow: count(cell.dow),
      hour: count(cell.hour),
      count: count(cell.count),
    })),
    topContextQnas: (data.top_context_qnas ?? []).map((row) => ({
      qnaId: count(row.qna_id),
      question: row.question ?? "",
      requested: count(row.requested),
      viewed: count(row.viewed),
      deleted: Boolean(row.deleted),
    })),
    requestedWithoutContext: count(data.requested_without_context),
    topViewedQnas: (data.top_viewed_qnas ?? []).map((row) => ({
      qnaId: count(row.qna_id),
      question: row.question ?? "",
      requested: count(row.requested),
      viewed: count(row.viewed),
      deleted: Boolean(row.deleted),
    })),
    topHospitals: (data.top_hospitals ?? []).map((row) => ({
      hospitalId: count(row.hospital_id),
      name: row.name ?? `병의원 #${count(row.hospital_id)}`,
      requested: count(row.requested),
      connected: count(row.connected),
      opened: count(row.opened),
      qnaViewed: count(row.qna_viewed),
    })),
  };
}

/** 기본 기간. 비우면 서버도 같은 값을 쓴다. */
export function defaultChatbotStatisticsRange(): DateRange {
  return buildPresetDateRange("recent30");
}

/**
 * URL의 from·to를 기간으로 읽는다. 하나만 있으면 그날 하루, 둘 다 없거나 틀리면 기본값.
 *
 * 뒤집히거나 366일을 넘는 기간도 그대로 돌려준다. 화면이 chatbotStatisticsRangeProblem으로 확인해
 * 기본 30일로 되돌리고 안내한다(§14). 여기서 몰래 바로잡으면 무엇이 잘못됐는지 보이지 않는다.
 */
export function parseChatbotStatisticsRange(params: URLSearchParams): DateRange {
  const from = parseDateParam(params.get("from"));
  const to = parseDateParam(params.get("to"));
  if (!from && !to) return defaultChatbotStatisticsRange();
  return { from: from ?? to, to: to ?? from };
}

/** 서버가 422로 막을 기간인지. 뒤집힘 → "reversed", 366일 초과 → "too_long", 문제 없으면 null. */
export function chatbotStatisticsRangeProblem(range: DateRange | undefined): "reversed" | "too_long" | null {
  const query = chatbotStatisticsQuery(range);
  const days = (new Date(query.to).getTime() - new Date(query.from).getTime()) / 86_400_000 + 1;
  if (days < 1) return "reversed";
  if (days > CHATBOT_STATISTICS_MAX_DAYS) return "too_long";
  return null;
}

/** 기본 기간이면 URL에 아무것도 남기지 않는다. */
export function buildChatbotStatisticsQueryString(range: DateRange | undefined): string {
  const defaults = defaultChatbotStatisticsRange();
  if (!range?.from) return "";
  const from = formatLocalDate(range.from);
  const to = formatLocalDate(range.to ?? range.from);
  if (from === formatLocalDate(defaults.from!) && to === formatLocalDate(defaults.to!)) return "";

  const params = new URLSearchParams({ from, to });
  return params.toString();
}

/** 서버 요청 파라미터. 기본 기간이어도 명시해 서버 시계와 어긋나지 않게 한다. */
export function chatbotStatisticsQuery(range: DateRange | undefined): { from: string; to: string } {
  const effective = range?.from ? range : defaultChatbotStatisticsRange();
  return { from: formatLocalDate(effective.from!), to: formatLocalDate(effective.to ?? effective.from!) };
}

/** "1분 40초", "48초", "2시간 5분". null이면 "—". */
export function formatChatbotSeconds(value: number | null): string {
  if (value === null) return "—";
  if (value < 60) return `${value}초`;
  const minutes = Math.floor(value / 60);
  const rest = value % 60;
  if (minutes < 60) return rest === 0 ? `${minutes}분` : `${minutes}분 ${rest}초`;
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return restMinutes === 0 ? `${hours}시간` : `${hours}시간 ${restMinutes}분`;
}

/** "83%". 분모가 0이면 "—". */
export function formatChatbotRatio(numerator: number, denominator: number): string {
  if (denominator <= 0) return "—";
  return `${Math.round((numerator / denominator) * 100)}%`;
}

/** 직전 기간 대비 증감. 둘 다 0이면 비우고, 앞 기간이 0이면 "—". */
export function formatChatbotTrend(current: number, previous: number): string | null {
  if (current === 0 && previous === 0) return null;
  if (previous === 0) return "직전 기간 0건";
  const delta = Math.round(((current - previous) / previous) * 100);
  return `직전 기간 대비 ${delta > 0 ? "+" : ""}${delta}%`;
}

/** 표본이 적으면 숫자 옆에 적는다. 두 건 중앙값을 통계로 읽으면 안 된다. */
export const CHATBOT_STATISTICS_SMALL_SAMPLE = 10;

export function formatChatbotNumber(value: number): string {
  return value.toLocaleString("ko-KR");
}

/**
 * 이용 지표를 보여 줄 수 있나. 수집 시작일이 기간 끝보다 뒤면(또는 이벤트가 없으면) 수집 전이다.
 *
 * 기간 일부만 수집됐어도 숫자는 보여 준다. 배포 뒤 한 달 동안 기본 30일 화면이 "수집 전"만
 * 보이면 쌓이는 데이터를 아무도 못 본다. 대신 어디서부터 센 것인지 옆에 적는다(usageCollectedNote).
 */
export function usageCollectedForPeriod(collectedSince: string | null, periodTo: string): boolean {
  if (!collectedSince) return false;
  return collectedSince <= periodTo;
}

/** 기간 일부만 수집됐을 때 숫자 옆에 붙일 말. 전부 수집됐으면 null. */
export function usageCollectedNote(collectedSince: string | null, periodFrom: string): string | null {
  if (!collectedSince || collectedSince <= periodFrom) return null;
  return `${collectedSince}부터 수집`;
}

export const CHATBOT_STATISTICS_WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;
