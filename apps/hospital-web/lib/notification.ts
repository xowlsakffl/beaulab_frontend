import { NOTIFICATION_INBOX_TABS, type DataTableMeta, type NotificationItemView } from "@beaulab/ui-admin";
import type { ProfileChangeRequest } from "./hospital-profile";

export type HospitalNotification = {
  id: number;
  title: string;
  type_label: string;
  body: string | null;
  status: "REVIEWING" | "APPROVED" | "REJECTED";
  read_at: string | null;
  created_at: string;
};
export type HospitalNotificationInbox = {
  rows: HospitalNotification[];
  unread_count: number;
  through_id: number;
  next_before_id: number | null;
  meta: DataTableMeta;
};
export type HospitalNotificationDetail = HospitalNotification & { request: ProfileChangeRequest | null };
export const notificationLabels = { REVIEWING: "검수", APPROVED: "승인", REJECTED: "반려" };
export const notificationColors = { REVIEWING: "orange", APPROVED: "success", REJECTED: "error" } as const;
export const notificationTabs = NOTIFICATION_INBOX_TABS;
export function hospitalNotificationView(row: HospitalNotification): NotificationItemView {
  return {
    title: row.title,
    body: null,
    typeLabel: row.type_label,
    statusLabel: null,
    reviewStatus: row.status,
    unread: !row.read_at,
    readLabel: row.read_at ? "읽음" : "안읽음",
    kind: "other",
    receivedAt: row.created_at,
    dateLabel: notificationDate(row.created_at),
  };
}
const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function notificationDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "-";
  const parts = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}
