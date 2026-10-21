"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  Button,
  RefreshCw,
  Spinner,
  NotificationInboxPopover,
  NotificationInboxRow,
  NotificationInboxEmpty,
} from "@beaulab/ui-admin";
import { useListData } from "@/hooks/common/useListData";
import { useNotificationFeed } from "@/hooks/notification/useNotificationFeed";
import { notificationApi } from "@/lib/notification/api";
import { EMPTY_NOTIFICATION_QUERY, notificationItemView } from "@/lib/notification/list";
import type { NotificationStatus, StaffNotification } from "@/lib/notification/types";
import { useStaffNotifications } from "./NotificationProvider";
import { NotificationReadAllButton } from "./NotificationReadAllButton";

const EMPTY_ROWS: StaffNotification[] = [];

export function NotificationDropdown() {
  const { inbox, loading, error, refresh } = useStaffNotifications();
  const [status, setStatus] = React.useState<NotificationStatus>("all");
  const pathname = usePathname();
  return (
    <NotificationInboxPopover
      key={pathname}
      count={inbox?.unreadCount}
      error={error}
      status={status}
      onStatusChange={setStatus}
      onRefresh={refresh}
      readAll={<NotificationReadAllButton />}
      renderFeed={(close) =>
        status === "all" ? (
          <NotificationRows
            key="all"
            rows={inbox?.rows ?? EMPTY_ROWS}
            status="all"
            nextCursor={inbox?.nextCursor ?? null}
            loading={loading && !inbox}
            error={error}
            refresh={refresh}
            onOpen={close}
          />
        ) : (
          <UnreadNotificationRows onOpen={close} />
        )
      }
    />
  );
}

function UnreadNotificationRows({ onOpen }: { onOpen: () => void }) {
  const { staffId } = useStaffNotifications();
  const query = React.useMemo(() => ({ ...EMPTY_NOTIFICATION_QUERY, status: "unread" as const }), []);
  const { rows, meta, loading, error, fetchList } = useListData({
    cacheNamespace: `notifications:${staffId}:dropdown`,
    query,
    fetchRows: notificationApi.getList,
    errorMessage: "알림을 불러오지 못했습니다.",
  });
  return (
    <NotificationRows
      rows={rows}
      status="unread"
      nextCursor={meta?.nextCursor ?? null}
      loading={loading}
      error={error}
      refresh={() => void fetchList(true)}
      onOpen={onOpen}
    />
  );
}

function NotificationRows({
  rows,
  status,
  nextCursor,
  loading,
  error,
  refresh,
  onOpen,
}: {
  rows: StaffNotification[];
  status: NotificationStatus;
  nextCursor: string | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
  onOpen: () => void;
}) {
  const { busy, openNotification } = useStaffNotifications();
  const feed = useNotificationFeed(rows, nextCursor, status, refresh);
  const { nextCursor: feedCursor, loading: feedLoading, error: feedError, loadNext } = feed;
  const scrollContainer = React.useRef<HTMLDivElement>(null);
  const sentinel = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!feedCursor || feedLoading || feedError || error || loading || !sentinel.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadNext();
      },
      { root: scrollContainer.current, rootMargin: "0px 0px 100px 0px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [feedCursor, feedLoading, feedError, loadNext, error, loading]);
  return (
    <div
      ref={scrollContainer}
      className="max-h-[360px] min-h-0 flex-1 overflow-y-auto overscroll-contain"
      aria-busy={loading || feed.loading}
    >
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner label="알림 불러오는 중" />
        </div>
      ) : error ? (
        <div className="space-y-3 px-4 py-8 text-center">
          <p role="alert" className="text-sm text-error-500">
            {error}
          </p>
          <Button variant="outline" size="sm" onClick={refresh}>
            <RefreshCw />
            다시 불러오기
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <NotificationInboxEmpty />
      ) : (
        <ul className="divide-y divide-gray-100">
          {feed.rows.map((row) => (
            <li key={row.id}>
              <NotificationInboxRow
                item={notificationItemView(row)}
                disabled={busy}
                onClick={() =>
                  void openNotification(row).then((opened) => {
                    if (opened) onOpen();
                  })
                }
              />
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && (
        <div ref={sentinel} className="flex min-h-2 justify-center px-4 py-2">
          {feed.loading ? (
            <Spinner label="이전 알림 불러오는 중" />
          ) : feed.error ? (
            <div className="space-y-2 text-center">
              <p role="alert" className="text-sm text-error-500">
                {feed.error}
              </p>
              <Button
                variant="ghost"
                size="icon"
                title="이전 알림 다시 불러오기"
                aria-label="이전 알림 다시 불러오기"
                onClick={() => void feed.loadNext()}
              >
                <RefreshCw />
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
