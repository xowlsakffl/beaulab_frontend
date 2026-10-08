import { parseDateParam } from "@/lib/common/date-range-filter";
import { labelReviewAllowStatus } from "@/lib/common/review-status";
import type { NotificationQuery, NotificationStatus } from "./types";

export const NOTIFICATION_TABS = [
  { value: "all", label: "전체" },
  { value: "unread", label: "안읽음" },
] as const satisfies readonly { value: NotificationStatus; label: string }[];

export const EMPTY_NOTIFICATION_QUERY: NotificationQuery = {
  status: "all",
  type: "",
  from: "",
  to: "",
  cursor: "",
};

export function parseNotificationQuery(params: { get: (key: string) => string | null }): NotificationQuery {
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  return {
    status: params.get("status") === "unread" ? "unread" : "all",
    type: params.get("type") ?? "",
    from: parseDateParam(from) ? from : "",
    to: parseDateParam(to) ? to : "",
    cursor: params.get("cursor") ?? "",
  };
}

export function notificationQueryString(query: NotificationQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value && !(key === "status" && value === "all")) params.set(key, value);
  }
  return params.toString();
}

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatNotificationDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : dateFormatter.format(date);
}

export function notificationHref(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) return null;
  const url = new URL(value, "https://staff.invalid");
  if (url.origin !== "https://staff.invalid" || url.pathname.startsWith("/api/")) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function isActiveNotificationConversation(href: string | null, pathname: string) {
  const target = notificationHref(href)?.split(/[?#]/)[0];
  return /^\/hospital-chatbot\/consultations\/[^/]+\/?$/.test(pathname) && target === pathname;
}

export function notificationTargetLabel(available: boolean, actionable: boolean, status: string | null) {
  if (!available) return "삭제된 대상";
  const labels: Record<string, string> = {
    WAITING: "상담 대기",
    CONNECTED: "상담 중",
    CLOSED: "상담 종료",
    ENDED: "상담 종료",
    COMPLETED: "완료",
    CANCELED: "취소",
    CANCELLED: "취소",
    NEW: "신규",
    RECEIVED: "접수",
    UNVERIFIED_REPORTED: "미인증 신고",
  };
  const label = labelReviewAllowStatus(status, "") || labels[status ?? ""];
  return actionable ? label || "확인 필요" : label ? `처리 완료 · ${label}` : "처리 완료";
}
