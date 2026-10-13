"use client";
import { useImmediateListFilters } from "@/hooks/common/useImmediateListFilters";

import React from "react";
import { ListBoard } from "@/components/common/ListBoard";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Button,
  DataTable,
  RefreshCw,
  SegmentedTabs,
  Settings,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { notificationApi, NOTIFICATION_CURSOR_EXPIRED_MESSAGE } from "@/lib/notification/api";
import {
  EMPTY_NOTIFICATION_QUERY,
  formatNotificationDate,
  NOTIFICATION_TABS,
  notificationQueryString,
  parseNotificationQuery,
} from "@/lib/notification/list";
import type { NotificationQuery, StaffNotification } from "@/lib/notification/types";
import { NotificationFilters } from "./NotificationFilters";
import { useStaffNotifications } from "./NotificationProvider";
import { NotificationReadAllButton } from "./NotificationReadAllButton";
import { NotificationSettingsModal } from "./NotificationSettingsModal";

export function NotificationsPage() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [query, setQuery] = React.useState(() => parseNotificationQuery(searchParams));
  const [draft, setDraft] = React.useState(query);
  const [previousCursors, setPreviousCursors] = React.useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const { inbox, reloadPreferences, navigating } = useStaffNotifications();
  const queryString = notificationQueryString(query);
  function apply(next: NotificationQuery) {
    const value = { ...next, cursor: "" };
    setQuery(value);
    setDraft(value);
    setPreviousCursors([]);
  }

  useImmediateListFilters(
    { type: draft.type, from: draft.from, to: draft.to },
    { type: query.type, from: query.from, to: query.to },
    (next) => apply({ ...query, ...next }),
    !(draft.from && draft.to && draft.from > draft.to),
  );

  return (
    <section className="min-w-0 space-y-4" aria-label="전체 알림">
      {pathname === "/notifications" && !navigating && (
        <NotificationQuerySync
          queryString={queryString}
          onNavigate={(params) => {
            const next = parseNotificationQuery(params);
            setQuery(next);
            setDraft(next);
            setPreviousCursors([]);
          }}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          items={NOTIFICATION_TABS}
          value={query.status}
          onValueChange={(status) => apply({ ...query, status })}
          className="w-56"
        />
        <div className="flex items-center gap-2">
          <NotificationReadAllButton />
          <Button
            variant="outline"
            size="icon"
            title="알림 수신 설정"
            aria-label="알림 수신 설정"
            onClick={() => {
              reloadPreferences();
              setSettingsOpen(true);
            }}
          >
            <Settings />
          </Button>
        </div>
      </div>
      <ListBoard>
        <NotificationFilters
          draft={draft}
          types={inbox?.types ?? []}
          onChange={setDraft}
          onReset={() => apply({ ...EMPTY_NOTIFICATION_QUERY, status: query.status })}
        />
        <NotificationResults
          key={queryString}
          query={query}
          canGoBack={previousCursors.length > 0}
          onNext={(cursor) => {
            setPreviousCursors((current) => [...current, query.cursor]);
            setQuery((current) => ({ ...current, cursor }));
          }}
          onPrevious={() => {
            const cursor = previousCursors.at(-1);
            if (cursor === undefined) return;
            setPreviousCursors((current) => current.slice(0, -1));
            setQuery((current) => ({ ...current, cursor }));
          }}
          onFirst={() => {
            setQuery((current) => ({ ...current, cursor: "" }));
            setPreviousCursors([]);
          }}
        />
      </ListBoard>
      {settingsOpen && <NotificationSettingsModal onClose={() => setSettingsOpen(false)} />}
    </section>
  );
}

function NotificationQuerySync({
  queryString,
  onNavigate,
}: {
  queryString: string;
  onNavigate: (params: URLSearchParams) => void;
}) {
  const searchParams = useSearchParams();
  useSyncCurrentPageQuery({ pathname: "/notifications", searchParams, queryString, onNavigate });
  return null;
}

const cellClassName = "px-4 py-4 align-middle text-sm text-gray-700";
const columns: DataTableColumn<StaffNotification>[] = [
  {
    key: "read",
    header: "상태",
    headerClassName: "w-24 px-4 py-3 text-left text-xs font-semibold text-gray-600",
    cellClassName,
    render: (row) => (
      <span className={row.readAt ? "text-gray-400" : "font-medium text-brand-600"}>
        {row.readAt ? "읽음" : "안읽음"}
      </span>
    ),
  },
  {
    key: "type",
    header: "유형",
    headerClassName: "w-44 px-4 py-3 text-left text-xs font-semibold text-gray-600",
    cellClassName,
    render: (row) => <span className="break-words">{row.typeLabel}</span>,
  },
  {
    key: "content",
    header: "알림",
    cellClassName,
    render: (row) => (
      <div className="min-w-0 space-y-1">
        <p className="font-medium break-words text-gray-900">
          {row.title}
          {row.eventCount > 1 ? ` (${row.eventCount}건)` : ""}
        </p>
        {row.body && <p className="line-clamp-2 break-words text-gray-600">{row.body}</p>}
        {row.statusLabel && <p className="text-xs text-gray-500">{row.statusLabel}</p>}
      </div>
    ),
  },
  {
    key: "date",
    header: "최근 수신일",
    headerClassName: "w-48 px-4 py-3 text-left text-xs font-semibold text-gray-600",
    cellClassName,
    render: (row) => (
      <time dateTime={row.lastReceivedAt} className="text-xs text-gray-500">
        {formatNotificationDate(row.lastReceivedAt)}
      </time>
    ),
  },
];

function NotificationResults({
  query,
  canGoBack,
  onNext,
  onPrevious,
  onFirst,
}: {
  query: NotificationQuery;
  canGoBack: boolean;
  onNext: (cursor: string) => void;
  onPrevious: () => void;
  onFirst: () => void;
}) {
  const { staffId, busy, openNotification } = useStaffNotifications();
  const { rows, meta, loading, refreshing, error, fetchList } = useListData({
    cacheNamespace: `notifications:${staffId}:page`,
    query,
    fetchRows: notificationApi.getList,
    errorMessage: "알림 목록을 불러오지 못했습니다.",
  });
  const disabled = loading || refreshing || busy;
  React.useEffect(() => {
    if (query.cursor && error === NOTIFICATION_CURSOR_EXPIRED_MESSAGE) onFirst();
  }, [error, query.cursor, onFirst]);
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      tableClassName="w-full table-fixed"
      loading={loading}
      refreshing={refreshing}
      error={error}
      emptyText="조건에 맞는 알림이 없습니다."
      title="알림 목록"
      rightActions={
        <Button
          variant="ghost"
          size="icon"
          title="알림 새로고침"
          aria-label="알림 새로고침"
          disabled={disabled}
          onClick={() => void fetchList(true)}
        >
          <RefreshCw className={refreshing ? "animate-spin" : ""} />
        </Button>
      }
      onRowClick={(row) => void openNotification(row)}
      isRowClickable={() => !disabled}
      getRowClassName={(row) => (row.readAt ? undefined : "bg-brand-50/30")}
      footerLeft={
        query.cursor ? (
          <Button variant="ghost" size="sm" disabled={disabled} onClick={onFirst}>
            처음으로
          </Button>
        ) : null
      }
      footerCenter={
        <div className="flex items-center gap-2">
          <Button variant="outline" disabled={disabled || !canGoBack} onClick={onPrevious}>
            <ArrowLeft />
            이전
          </Button>
          <Button
            variant="outline"
            disabled={disabled || !!error || !meta?.nextCursor}
            onClick={() => {
              if (meta?.nextCursor) onNext(meta.nextCursor);
            }}
          >
            다음
            <ArrowRight />
          </Button>
        </div>
      }
    />
  );
}
