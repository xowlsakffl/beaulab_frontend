import { parseDateParam } from "@/lib/common/date-range-filter";
import { formatKoreaDateTime } from "@/lib/common/date-time";
import { labelReviewAllowStatus } from "@/lib/common/review-status";
import type { NotificationQuery, NotificationStatus, StaffNotification } from "./types";
import { NOTIFICATION_INBOX_TABS, type NotificationItemView } from "@beaulab/ui-admin";

export const NOTIFICATION_TABS = NOTIFICATION_INBOX_TABS satisfies readonly {
  value: NotificationStatus;
  label: string;
}[];

export function notificationItemView(row: StaffNotification): NotificationItemView {
  return {
    title: row.title + (row.eventCount > 1 ? ` (${row.eventCount}건)` : ""),
    body: row.body,
    typeLabel: row.typeLabel,
    statusLabel: row.statusLabel,
    unread: row.unreadActive,
    readLabel: notificationReadLabel(row),
    receivedAt: row.lastReceivedAt,
    dateLabel: formatNotificationDate(row.lastReceivedAt),
    kind: row.type.includes("hospital_event_ad")
      ? "ad"
      : row.type.includes("hospital_event_db") || row.type.includes("real_model")
        ? "db"
        : row.type.includes("chatbot") || row.type.includes("remote_consultation")
          ? "chat"
          : row.type.includes("hospital_event")
            ? "event"
            : "other",
  };
}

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
    cursor: "",
  };
}

export function notificationQueryString(query: NotificationQuery) {
  const params = new URLSearchParams();
  // 커서는 페이지 이동 이력과 함께 메모리에서 관리하고 URL에는 필터만 보관한다.
  const { status, type, from, to } = query;
  for (const [key, value] of Object.entries({ status, type, from, to })) {
    if (value && !(key === "status" && value === "all")) params.set(key, value);
  }
  return params.toString();
}

export function formatNotificationDate(value: string) {
  return formatKoreaDateTime(value);
}

export function notificationReadLabel(row: Pick<StaffNotification, "readAt" | "unreadActive">) {
  return row.readAt ? "읽음" : row.unreadActive ? "안읽음" : "알림 종료";
}

export function notificationHref(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) return null;
  const url = new URL(value, "https://staff.invalid");
  if (url.origin !== "https://staff.invalid" || url.pathname.startsWith("/api/")) return null;
  // 알림은 미확인 신청 목록으로 진입하고, 상세 조회 성공 시에만 해당 요청을 읽는다.
  if (/^\/hospital-manage\/hospitals\/\d+\/?$/.test(url.pathname) && url.searchParams.get("profileChanges") === "1") {
    url.searchParams.delete("profileChangeId");
  }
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
