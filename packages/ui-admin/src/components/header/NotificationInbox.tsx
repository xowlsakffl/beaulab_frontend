"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, Database, Megaphone, MessagesSquare, X } from "../../icons";
import { Button, Dropdown, SegmentedTabs, StatusValueBadge } from "../ui";
import { ReviewStatusIcon } from "../ui/review/ReviewStatusIcon";
import type { DataTableColumn } from "../tables";

export const NOTIFICATION_INBOX_TABS = [
  { value: "all", label: "전체" },
  { value: "unread", label: "안읽음" },
] as const;
export type NotificationInboxStatus = "all" | "unread";
export type NotificationItemView = {
  title: string;
  body?: string | null;
  typeLabel: string;
  statusLabel?: string | null;
  reviewStatus?: string | null;
  unread: boolean;
  readLabel: string;
  kind: "ad" | "db" | "chat" | "event" | "other";
  receivedAt: string;
  dateLabel: string;
};

export function NotificationInboxIcon({ item }: { item: NotificationItemView }) {
  const Icon = { ad: Megaphone, db: Database, chat: MessagesSquare, event: CalendarDays, other: Bell }[item.kind];
  const colors = {
    ad: "bg-purple-50 text-purple-600",
    db: "bg-emerald-50 text-emerald-600",
    chat: "bg-blue-50 text-blue-600",
    event: "bg-amber-50 text-amber-600",
    other: "bg-gray-100 text-gray-500",
  }[item.kind];
  return (
    <span
      className={`relative flex size-9 shrink-0 items-center justify-center rounded-lg ${item.reviewStatus ? "" : colors}`}
    >
      {item.reviewStatus ? (
        <ReviewStatusIcon status={item.reviewStatus} />
      ) : (
        <Icon className="size-[18px]" aria-hidden />
      )}
      {item.unread && (
        <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-brand-500 ring-2 ring-white" />
      )}
      <span className="sr-only">{item.readLabel}</span>
    </span>
  );
}

export function NotificationInboxRow({
  item,
  disabled,
  onClick,
  compact = false,
}: {
  item: NotificationItemView;
  disabled?: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-60 ${item.unread ? "bg-brand-50/40" : ""}`}
    >
      <NotificationInboxIcon item={item} />
      <span className="min-w-0 flex-1 space-y-1">
        {!compact && item.typeLabel.trim() !== item.title.trim() && (
          <span className="block text-xs text-gray-500">{item.typeLabel}</span>
        )}
        <span
          className={`${compact ? "line-clamp-2" : "block"} text-[13px] break-words ${item.unread ? "font-semibold text-gray-900" : "font-medium text-gray-600"}`}
        >
          {item.title}
        </span>
        {!compact && item.body && (
          <span className="line-clamp-2 text-xs leading-5 break-words text-gray-500">{item.body}</span>
        )}
        {!compact && item.statusLabel && <span className="block text-xs text-gray-500">{item.statusLabel}</span>}
        <time dateTime={item.receivedAt} className="block text-xs text-gray-500">
          {item.dateLabel}
        </time>
      </span>
    </button>
  );
}

export function NotificationInboxEmpty() {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-gray-400">
      <Bell className="size-6" aria-hidden />
      <p className="text-[13px] text-gray-500">알림이 없습니다.</p>
    </div>
  );
}

export function notificationInboxColumns<T>(view: (row: T) => NotificationItemView): DataTableColumn<T>[] {
  const cellClassName = "px-3 py-3 align-middle text-theme-sm text-gray-700";
  const headerClassName = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
  return [
    {
      key: "read",
      header: "상태",
      headerClassName: `${headerClassName} w-28`,
      cellClassName,
      render: (row) => {
        const item = view(row);
        return <StatusValueBadge size="sm" color={item.unread ? "primary" : "gray"} label={item.readLabel} />;
      },
    },
    {
      key: "type",
      header: "유형",
      headerClassName: `${headerClassName} w-44`,
      cellClassName,
      render: (row) => <span className="break-words">{view(row).typeLabel}</span>,
    },
    {
      key: "content",
      header: "알림",
      headerClassName,
      cellClassName,
      render: (row) => {
        const item = view(row);
        return (
          <div className="min-w-0 overflow-hidden">
            <div className="flex min-w-0 items-center gap-2">
              <p className="min-w-0 truncate font-medium text-gray-900">{item.title}</p>
              {item.statusLabel && !item.title.includes(item.statusLabel) && (
                <span className="shrink-0 text-xs text-gray-500">{item.statusLabel}</span>
              )}
            </div>
            {item.body && <p className="mt-1 truncate text-xs text-gray-500">{item.body}</p>}
          </div>
        );
      },
    },
    {
      key: "date",
      header: "최근 수신일",
      headerClassName: `${headerClassName} w-44`,
      cellClassName,
      render: (row) => (
        <time dateTime={view(row).receivedAt} className="whitespace-nowrap text-gray-500">
          {view(row).dateLabel}
        </time>
      ),
    },
  ];
}

export function NotificationInboxPopover({
  count,
  error,
  status,
  onStatusChange,
  onRefresh,
  readAll,
  renderFeed,
}: {
  count?: number;
  error?: string | null;
  status: NotificationInboxStatus;
  onStatusChange: (status: NotificationInboxStatus) => void;
  onRefresh: () => void;
  readAll: ReactNode;
  renderFeed: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const close = useCallback(() => setOpen(false), []);
  useLayoutEffect(() => {
    if (!open) return;
    const positionPanel = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(420, window.innerWidth - 24);
      setPosition({
        position: "fixed",
        top: Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - 160)),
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
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        close();
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open, close]);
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
          if (!open) onRefresh();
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
                aria-label="알림"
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
                    {readAll}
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
                    items={NOTIFICATION_INBOX_TABS}
                    value={status}
                    onValueChange={onStatusChange}
                  />
                </div>
                {renderFeed(close)}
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
