"use client";

import React from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { ArrowRight, Bell, Button, Dropdown, RefreshCw, SegmentedTabs, Spinner, X } from "@beaulab/ui-admin";
import { useListData } from "@/hooks/common/useListData";
import { useNotificationFeed } from "@/hooks/notification/useNotificationFeed";
import { notificationApi } from "@/lib/notification/api";
import { EMPTY_NOTIFICATION_QUERY, formatNotificationDate, NOTIFICATION_TABS } from "@/lib/notification/list";
import type { NotificationStatus, StaffNotification } from "@/lib/notification/types";
import { useStaffNotifications } from "./NotificationProvider";
import { NotificationReadAllButton } from "./NotificationReadAllButton";
import { NotificationItemIcon } from "./NotificationItemIcon";

const EMPTY_ROWS: StaffNotification[] = [];

export function NotificationDropdown() {
  const { inbox, loading, error, refresh } = useStaffNotifications();
  const [open, setOpen] = React.useState(false);
  const [status, setStatus] = React.useState<NotificationStatus>("all");
  const [position, setPosition] = React.useState<React.CSSProperties | null>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const panelId = React.useId();
  const count = inbox?.unreadCount;
  const close = React.useCallback(() => setOpen(false), []);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);
  React.useLayoutEffect(() => {
    if (!open) return;
    const positionPanel = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(420, window.innerWidth - 24);
      const top = Math.min(rect.bottom + 8, window.innerHeight - 160);
      setPosition({
        position: "fixed",
        top: Math.max(12, top),
        left: Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12)),
        width,
        zIndex: 100001,
      });
    };
    positionPanel();
    const frame = window.requestAnimationFrame(() => panel.current?.focus());
    window.addEventListener("resize", positionPanel);
    window.addEventListener("scroll", positionPanel, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", positionPanel);
      window.removeEventListener("scroll", positionPanel, true);
    };
  }, [open]);
  React.useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);

  return (
    <>
      <Button
        ref={trigger}
        type="button"
        variant="outline"
        size="icon"
        className="dropdown-toggle relative size-11 shrink-0 rounded-full border-gray-200 text-gray-600"
        title={error ? "알림 조회 실패" : "알림"}
        aria-label={count === undefined ? "알림" : `알림, 안읽음 ${count}개`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (!open) refresh();
          setOpen((value) => !value);
        }}
      >
        <Bell className="size-5" />
        {!!count && (
          <span className="absolute -top-1 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-semibold text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
        {error && count === undefined && (
          <span aria-hidden className="absolute top-0 right-0 size-2 rounded-full bg-warning-500" />
        )}
      </Button>
      {open &&
        position &&
        createPortal(
          <div style={position}>
            <Dropdown isOpen onClose={close} className="!relative !mt-0 !rounded-lg">
              <div
                id={panelId}
                ref={panel}
                role="dialog"
                aria-label="직원 알림"
                tabIndex={-1}
                className="flex min-h-48 flex-col outline-none"
                style={{ maxHeight: `calc(100dvh - ${Number(position.top) + 12}px)` }}
                onBlur={(event) => {
                  if (
                    event.relatedTarget &&
                    !event.currentTarget.contains(event.relatedTarget) &&
                    event.relatedTarget !== trigger.current
                  )
                    close();
                }}
              >
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-gray-900">알림</h2>
                    {!!count && (
                      <span className="rounded bg-brand-50 px-1.5 py-0.5 text-xs font-semibold text-brand-600">
                        {count.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <NotificationReadAllButton />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-md p-0"
                      title="알림 닫기"
                      aria-label="알림 닫기"
                      onClick={() => {
                        close();
                        trigger.current?.focus();
                      }}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
                <div className="shrink-0 border-b border-gray-200 px-4 py-3">
                  <SegmentedTabs
                    variant="brand"
                    size="sm"
                    items={NOTIFICATION_TABS}
                    value={status}
                    onValueChange={setStatus}
                  />
                </div>
                {status === "all" ? (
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
                )}
                <Link
                  href="/notifications"
                  onClick={close}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-b-lg border-t border-gray-200 px-4 py-3 text-[13px] font-medium text-gray-600 hover:bg-brand-50 hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  전체 알림 보기
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            </Dropdown>
          </div>,
          document.body,
        )}
    </>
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
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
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
        <div className="flex flex-col items-center gap-3 px-4 py-12 text-gray-400">
          <Bell className="size-6" aria-hidden />
          <p className="text-[13px] text-gray-500">알림이 없습니다.</p>
        </div>
      ) : (
        <ul className="divide-y divide-gray-100">
          {feed.rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void openNotification(row).then((opened) => {
                    if (opened) onOpen();
                  })
                }
                className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-60 ${!row.unreadActive ? "" : "bg-brand-50/40"}`}
              >
                <NotificationItemIcon row={row} />
                <span className="min-w-0 flex-1 space-y-1">
                  {row.typeLabel.trim() !== row.title.trim() && (
                    <span className="block text-xs text-gray-500">{row.typeLabel}</span>
                  )}
                  <span
                    className={`block text-[13px] break-words ${!row.unreadActive ? "font-medium text-gray-600" : "font-semibold text-gray-900"}`}
                  >
                    {row.title}
                    {row.eventCount > 1 ? ` (${row.eventCount}건)` : ""}
                  </span>
                  {row.body && (
                    <span className="line-clamp-2 block text-xs leading-5 break-words text-gray-500">{row.body}</span>
                  )}
                  {row.statusLabel && (
                    <span
                      className={`block text-xs ${row.targetActionable ? "text-gray-500" : "font-medium text-gray-600"}`}
                    >
                      {row.statusLabel}
                    </span>
                  )}
                  <time dateTime={row.lastReceivedAt} className="block text-xs text-gray-500">
                    {formatNotificationDate(row.lastReceivedAt)}
                  </time>
                </span>
              </button>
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
