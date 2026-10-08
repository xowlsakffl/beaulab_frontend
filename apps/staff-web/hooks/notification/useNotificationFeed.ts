"use client";

import React from "react";
import { isApiRequestCanceledError } from "@/lib/common/api";
import { getListDataCacheVersion } from "@/lib/common/list-data-cache";
import { notificationApi, NOTIFICATION_CURSOR_EXPIRED_MESSAGE } from "@/lib/notification/api";
import { EMPTY_NOTIFICATION_QUERY } from "@/lib/notification/list";
import type { NotificationStatus, StaffNotification } from "@/lib/notification/types";

type FeedState = {
  source: StaffNotification[];
  rows: StaffNotification[];
  nextCursor: string | null;
  loading: boolean;
  error: string | null;
};

export function useNotificationFeed(
  firstRows: StaffNotification[],
  firstCursor: string | null,
  status: NotificationStatus,
  refresh: () => void,
) {
  const [state, setState] = React.useState<FeedState | null>(null);
  const controller = React.useRef<AbortController | null>(null);
  const refreshRef = React.useRef(refresh);
  React.useLayoutEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);
  React.useEffect(
    () => () => {
      controller.current?.abort();
    },
    [firstRows, status],
  );
  const current = state?.source === firstRows ? state : null;
  const nextCursor = current ? current.nextCursor : firstCursor;
  const rows = React.useMemo(() => {
    const unique = new Map(firstRows.map((row) => [row.id, row]));
    current?.rows.forEach((row) => {
      if (!unique.has(row.id)) unique.set(row.id, row);
    });
    return [...unique.values()];
  }, [firstRows, current]);

  const loadNext = React.useCallback(async () => {
    if (!nextCursor || (controller.current && !controller.current.signal.aborted)) return;
    const request = new AbortController();
    const version = getListDataCacheVersion("notifications");
    controller.current = request;
    setState((previous) => ({
      source: firstRows,
      rows: previous?.source === firstRows ? previous.rows : [],
      nextCursor,
      loading: true,
      error: null,
    }));
    try {
      const page = await notificationApi.getList(
        { ...EMPTY_NOTIFICATION_QUERY, status, cursor: nextCursor },
        request.signal,
      );
      if (request.signal.aborted) return;
      if (version !== getListDataCacheVersion("notifications")) {
        setState({ source: firstRows, rows: [], nextCursor: null, loading: false, error: null });
        refreshRef.current();
        return;
      }
      setState((previous) => ({
        source: firstRows,
        rows: [...(previous?.source === firstRows ? previous.rows : []), ...page.rows],
        nextCursor: page.meta.nextCursor,
        loading: false,
        error: null,
      }));
    } catch (failure) {
      if (request.signal.aborted || isApiRequestCanceledError(failure)) return;
      const error = failure instanceof Error ? failure.message : "이전 알림을 불러오지 못했습니다.";
      if (error === NOTIFICATION_CURSOR_EXPIRED_MESSAGE) {
        setState({ source: firstRows, rows: [], nextCursor: null, loading: false, error: null });
        refreshRef.current();
      } else
        setState((previous) => ({
          source: firstRows,
          rows: previous?.source === firstRows ? previous.rows : [],
          nextCursor,
          loading: false,
          error,
        }));
    } finally {
      if (controller.current === request) controller.current = null;
    }
  }, [firstRows, nextCursor, status]);

  return { rows, nextCursor, loading: current?.loading ?? false, error: current?.error ?? null, loadNext };
}
