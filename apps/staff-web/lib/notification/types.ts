export type NotificationStatus = "all" | "unread";

export type NotificationTarget = { target_type: string; target_id: number };
export type NotificationTargetUnread = NotificationTarget & { unread_count: number };

export type StaffNotification = {
  id: string;
  type: string;
  typeLabel: string;
  title: string;
  body: string;
  eventCount: number;
  createdAt: string;
  lastReceivedAt: string;
  lastReceiptId: number;
  readAt: string | null;
  unreadActive: boolean;
  href: string | null;
  statusLabel: string | null;
  targetStatus: string | null;
  eventReviewStatus: string | null;
  targetAvailable: boolean;
  targetActionable: boolean;
  latestMessageId: number | null;
};

export type NotificationQuery = {
  status: NotificationStatus;
  type: string;
  from: string;
  to: string;
  cursor: string;
};

export type NotificationPage = {
  rows: StaffNotification[];
  meta: { nextCursor: string | null; readAllToken: string | null; types: NotificationType[] };
};

export type NotificationType = { type: string; label: string; inApp: boolean };

export type NotificationInbox = {
  rows: StaffNotification[];
  nextCursor: string | null;
  unreadCount: number;
  menuBadges: import("@/lib/common/navigation-badges").NavigationBadgeMap;
  readAllToken: string | null;
  types: NotificationType[];
};

export type NotificationPreferences = {
  soundEnabled: boolean;
  types: { type: string; label: string; inApp: boolean }[];
};

// 서버 DTO는 API 어댑터에서만 사용하고 화면과 조회 수명은 이 모델을 공유한다.
export type NotificationApi = {
  getInbox: (signal: AbortSignal) => Promise<NotificationInbox>;
  getList: (query: NotificationQuery, signal: AbortSignal) => Promise<NotificationPage>;
  markRead: (row: StaffNotification) => Promise<StaffNotification>;
  markAllRead: (token: string) => Promise<void>;
  getPreferences: (signal: AbortSignal) => Promise<NotificationPreferences>;
  savePreferences: (preferences: NotificationPreferences) => Promise<NotificationPreferences>;
};
