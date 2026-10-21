import { isApiSuccess } from "@beaulab/types";
import { api } from "@/lib/common/api";
import { notificationHref, notificationTargetLabel } from "./list";
import type {
  NotificationApi,
  NotificationQuery,
  NotificationTarget,
  NotificationTargetUnread,
  StaffNotification,
} from "./types";
import { announceNotificationRead } from "./view-read";
import { getSession } from "@/lib/common/auth/session";

type NotificationDto = {
  id: string | number;
  event_type: string;
  title: string;
  event_count: number;
  read_at: string | null;
  unread_active: boolean;
  created_at: string;
  updated_at: string;
  last_received_at: string | null;
  last_receipt_id: number;
  target_route: string | null;
  target_available: boolean;
  target_actionable: boolean;
  target_status: string | null;
  event_review_status: string | null;
  latest_message_id: number | null;
  payload: { hospital_id?: number; hospital_name?: string; target_name?: string; message_id?: number };
};

type TypeDto = { event_type: string; title: string; target_type: string; in_app: boolean };

type ListDto = {
  items: NotificationDto[];
  next_cursor: string | null;
  unread_count: number;
  menu_badges: import("@/lib/common/navigation-badges").NavigationBadgeMap;
  read_all_token: string | null;
  types: TypeDto[];
};

export const NOTIFICATION_CURSOR_EXPIRED_MESSAGE = "알림 목록이 변경되어 처음부터 다시 조회합니다.";

export async function getUnreadNotificationTargets(targets: NotificationTarget[], signal: AbortSignal) {
  // 읽기 전용 POST다. 업무 목록 캐시와 알림 갱신을 다시 무효화하지 않는다.
  const response = await api.raw<{ targets: NotificationTargetUnread[] }>("/notifications/unread-targets", {
    method: "POST",
    body: { targets },
    signal,
  });
  if (!isApiSuccess(response)) throw new Error(response.error.message || "미확인 알림을 불러오지 못했습니다.");
  return response.data.targets;
}

function notificationRow(item: NotificationDto, types: TypeDto[] = []): StaffNotification {
  return {
    id: String(item.id),
    type: item.event_type,
    typeLabel: types.find((type) => type.event_type === item.event_type)?.title ?? "알림",
    title: item.title,
    body: [
      ...new Set(
        [item.payload?.hospital_name, item.payload?.target_name].filter(
          (value) => typeof value === "string" && value.trim(),
        ),
      ),
    ].join(" · "),
    eventCount: item.event_count,
    createdAt: item.created_at,
    lastReceivedAt: item.last_received_at ?? item.created_at,
    lastReceiptId: item.last_receipt_id ?? 0,
    readAt: item.read_at,
    unreadActive: item.unread_active ?? item.read_at === null,
    href: item.target_available ? notificationHref(item.target_route) : null,
    statusLabel: item.event_review_status
      ? item.target_available
        ? null
        : "삭제된 대상"
      : notificationTargetLabel(item.target_available, item.target_actionable, item.target_status),
    targetStatus: item.target_status,
    eventReviewStatus: item.event_review_status,
    targetAvailable: item.target_available,
    targetActionable: item.target_actionable,
    latestMessageId: item.latest_message_id,
  };
}

async function list(query: NotificationQuery, signal: AbortSignal) {
  const result = await api.rawWithResponse<ListDto>("/notifications", {
    method: "GET",
    signal,
    query: {
      unread_only: query.status === "unread" ? 1 : 0,
      event_type: query.type || undefined,
      start_date: query.from || undefined,
      end_date: query.to || undefined,
      cursor: query.cursor || undefined,
      limit: 20,
    },
  });
  if (result.response.status === 422 && query.cursor) throw new Error(NOTIFICATION_CURSOR_EXPIRED_MESSAGE);
  const response = result.payload;
  if (!isApiSuccess(response)) throw new Error(response.error.message || "알림을 불러오지 못했습니다.");
  const data = response.data;
  const types = (data.types ?? []).map((type) => ({ type: type.event_type, label: type.title, inApp: type.in_app }));
  const rows = data.items.map((item) => notificationRow(item, data.types));
  return {
    rows,
    nextCursor: data.next_cursor,
    unreadCount: data.unread_count,
    menuBadges: data.menu_badges ?? {},
    readAllToken: data.read_all_token,
    types,
    meta: { nextCursor: data.next_cursor, readAllToken: data.read_all_token, types },
  };
}

export const notificationApi: NotificationApi = {
  getInbox: (signal) => list({ status: "all", type: "", from: "", to: "", cursor: "" }, signal),
  getList: list,
  async markRead(row) {
    const response = await api.patch<{ notification: NotificationDto; changed: boolean; unread_count: number }>(
      `/notifications/${encodeURIComponent(row.id)}/read`,
      {
        expected_event_count: row.eventCount,
        ...(row.latestMessageId === null ? {} : { latest_message_id: row.latestMessageId }),
      },
    );
    if (!isApiSuccess(response)) throw new Error(response.error.message || "읽음 처리하지 못했습니다.");
    announceNotificationRead(String(getSession()?.profile.id ?? ""));
    return notificationRow(response.data.notification);
  },
  async markAllRead(token) {
    const response = await api.post("/notifications/read-all", { read_all_token: token });
    if (!isApiSuccess(response)) throw new Error(response.error.message || "모두 읽음 처리하지 못했습니다.");
    announceNotificationRead(String(getSession()?.profile.id ?? ""));
  },
  async getPreferences(signal) {
    const response = await api.get<{ preferences: TypeDto[] }>("/notifications/preferences", undefined, { signal });
    if (!isApiSuccess(response)) throw new Error(response.error.message || "알림 수신 설정을 불러오지 못했습니다.");
    return {
      soundEnabled: false,
      types: response.data.preferences.map((item) => ({
        type: item.event_type,
        label: item.title,
        inApp: item.in_app,
      })),
    };
  },
  async savePreferences(preferences) {
    if (!preferences.types.length) return preferences;
    const response = await api.put<{ preferences: TypeDto[] }>("/notifications/preferences", {
      preferences: preferences.types.map((item) => ({ event_type: item.type, in_app: item.inApp })),
    });
    if (!isApiSuccess(response)) throw new Error(response.error.message || "알림 수신 설정을 저장하지 못했습니다.");
    return {
      soundEnabled: false,
      types: response.data.preferences.map((item) => ({
        type: item.event_type,
        label: item.title,
        inApp: item.in_app,
      })),
    };
  },
};
