"use client";
import { useImmediateListFilters } from "@/hooks/common/useImmediateListFilters";

import React from "react";
import { ListBoard } from "@/components/common/ListBoard";
import { usePathname, useSearchParams } from "next/navigation";
import { Button, DataTable, Pagination, SegmentedTabs, Settings, notificationInboxColumns } from "@beaulab/ui-admin";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { notificationApi, NOTIFICATION_CURSOR_EXPIRED_MESSAGE } from "@/lib/notification/api";
import {
  EMPTY_NOTIFICATION_QUERY,
  NOTIFICATION_TABS,
  notificationQueryString,
  notificationItemView,
  parseNotificationQuery,
} from "@/lib/notification/list";
import type { NotificationQuery } from "@/lib/notification/types";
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
          variant="brand"
          size="lg"
          items={NOTIFICATION_TABS}
          value={query.status}
          onValueChange={(status) => apply({ ...query, status })}
          className="w-max"
        />
      </div>
      <ListBoard>
        <NotificationResults
          filters={{
            draft,
            types: inbox?.types ?? [],
            onChange: setDraft,
            onReset: () => apply({ ...EMPTY_NOTIFICATION_QUERY, status: query.status }),
            actions: (
              <>
                <NotificationReadAllButton />
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8 rounded-md p-0"
                  title="알림 수신 설정"
                  aria-label="알림 수신 설정"
                  onClick={() => {
                    void reloadPreferences();
                    setSettingsOpen(true);
                  }}
                >
                  <Settings className="size-4" />
                </Button>
              </>
            ),
          }}
          query={query}
          currentPage={previousCursors.length + 1}
          onPageChange={(page, nextCursor) => {
            if (page === previousCursors.length + 2 && nextCursor) {
              setPreviousCursors((current) => [...current, query.cursor]);
              setQuery((current) => ({ ...current, cursor: nextCursor }));
              return;
            }
            const cursor = previousCursors[page - 1];
            if (cursor === undefined) return;
            setPreviousCursors((current) => current.slice(0, page - 1));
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

const columns = notificationInboxColumns(notificationItemView);

function NotificationResults({
  filters,
  query,
  currentPage,
  onPageChange,
  onFirst,
}: {
  filters: React.ComponentProps<typeof NotificationFilters>;
  query: NotificationQuery;
  currentPage: number;
  onPageChange: (page: number, nextCursor: string | null) => void;
  onFirst: () => void;
}) {
  const { staffId, busy, openNotification } = useStaffNotifications();
  const { rows, meta, loading, refreshing, error } = useListData({
    cacheNamespace: `notifications:${staffId}:page`,
    query,
    fetchRows: notificationApi.getList,
    errorMessage: "알림 목록을 불러오지 못했습니다.",
  });
  const disabled = loading || refreshing || busy;
  // 전체 건수 대신 이미 조회한 페이지와 서버가 확인한 다음 페이지까지만 이동한다.
  const availablePages = currentPage + (!error && meta?.nextCursor ? 1 : 0);
  React.useEffect(() => {
    if (query.cursor && error === NOTIFICATION_CURSOR_EXPIRED_MESSAGE) onFirst();
  }, [error, query.cursor, onFirst]);
  return (
    <>
      <NotificationFilters {...filters} />
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(row) => row.id}
        tableClassName="w-full table-fixed"
        loading={loading}
        loadingVariant="spinner"
        refreshing={refreshing}
        error={error}
        emptyText="조건에 맞는 알림이 없습니다."
        onRowClick={(row) => void openNotification(row)}
        isRowClickable={() => !disabled}
        getRowClassName={(row) => (!row.unreadActive ? undefined : "bg-brand-50/30")}
        footerCenter={
          <Pagination
            currentPage={currentPage}
            totalPages={availablePages}
            onPageChange={(page) => onPageChange(page, meta?.nextCursor ?? null)}
            disabled={disabled}
          />
        }
      />
    </>
  );
}
