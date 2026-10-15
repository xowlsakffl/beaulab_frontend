"use client";

import React from "react";
import { isApiRequestCanceledError, NAVIGATION_BADGE_REFRESH_EVENT } from "@/lib/common/api";
import { NOTIFICATION_READ_EVENT } from "@/lib/notification/view-read";
import { invalidateListDataCache } from "@/lib/common/list-data-cache";
import { subscribeNotificationInbox } from "@/lib/notification/subscription";
import type { NotificationApi, NotificationInbox, StaffNotification } from "@/lib/notification/types";

export function useNotificationInbox(
  api: NotificationApi,
  staffId: string,
  onNew: (rows: StaffNotification[]) => void,
) {
  const [inbox, setInbox] = React.useState<NotificationInbox | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [ready, setReady] = React.useState(false);
  const [changeRevision, setChangeRevision] = React.useState(0);
  const refreshRef = React.useRef<(includeLists: boolean) => void>(() => undefined);
  const onNewRef = React.useRef(onNew);
  React.useLayoutEffect(() => {
    onNewRef.current = onNew;
  }, [onNew]);

  React.useEffect(() => {
    if (!staffId) return;
    let disposed = false;
    let pending = false;
    let invalidated = false;
    let listsDirty = false;
    let initialized = false;
    let revision = 0;
    let latestReceiptId = 0;
    let request: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const seen = new Map<string, number>();

    const refresh = async () => {
      if (disposed || document.visibilityState !== "visible") return;
      if (pending) {
        invalidated = true;
        return;
      }
      pending = true;
      invalidated = false;
      const controller = new AbortController();
      const requestRevision = revision;
      request = controller;
      setLoading(true);
      try {
        const result = await api.getInbox(controller.signal);
        if (disposed || controller.signal.aborted || requestRevision !== revision) return;
        // 초기 과거 알림과 권한 변경으로 뒤늦게 나타난 오래된 행은 토스트하지 않는다.
        const fresh = initialized
          ? result.rows.filter(
              (row) =>
                row.unreadActive &&
                result.types.some((type) => type.type === row.type && type.inApp) &&
                (seen.has(row.id) ? row.eventCount > seen.get(row.id)! : row.lastReceiptId > latestReceiptId),
            )
          : [];
        result.rows.forEach((row) => {
          seen.set(row.id, Math.max(seen.get(row.id) ?? 0, row.eventCount));
          latestReceiptId = Math.max(latestReceiptId, row.lastReceiptId);
        });
        initialized = true;
        while (seen.size > 500) seen.delete(seen.keys().next().value!);
        setInbox(result);
        setError(null);
        if (fresh.length && document.visibilityState === "visible") onNewRef.current(fresh);
      } catch (failure) {
        if (
          !disposed &&
          !controller.signal.aborted &&
          requestRevision === revision &&
          !isApiRequestCanceledError(failure)
        )
          setError(failure instanceof Error ? failure.message : "알림을 불러오지 못했습니다.");
      } finally {
        pending = false;
        if (!disposed) {
          setLoading(false);
          if (invalidated) timer = setTimeout(flush, 250);
        }
      }
    };
    const flush = () => {
      if (disposed || document.visibilityState !== "visible") return;
      setChangeRevision((value) => value + 1);
      if (listsDirty) {
        listsDirty = false;
        invalidateListDataCache("notifications");
      }
      void refresh();
    };
    const invalidate = (includeLists = true) => {
      revision += 1;
      invalidated = true;
      listsDirty ||= includeLists;
      clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      timer = setTimeout(flush, 250);
    };
    refreshRef.current = invalidate;
    const stop = subscribeNotificationInbox(staffId, () => invalidate(), setReady);
    const localChanged = () => invalidate();
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel(`staff:${staffId}:notifications`);
      channel.onmessage = localChanged;
    } catch {
      /* 실시간 연결이 불가능한 브라우저는 주기 조회로 복구한다. */
    }
    window.addEventListener(NOTIFICATION_READ_EVENT, localChanged);
    window.addEventListener(NAVIGATION_BADGE_REFRESH_EVENT, localChanged);
    const visible = () => {
      if (document.visibilityState === "visible") invalidate();
    };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("focus", visible);
    void refresh();
    return () => {
      disposed = true;
      refreshRef.current = () => undefined;
      request?.abort();
      clearTimeout(timer);
      stop();
      channel?.close();
      window.removeEventListener(NOTIFICATION_READ_EVENT, localChanged);
      window.removeEventListener(NAVIGATION_BADGE_REFRESH_EVENT, localChanged);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("focus", visible);
    };
  }, [api, staffId]);

  React.useEffect(() => {
    const timer = window.setInterval(
      () => {
        if (document.visibilityState === "visible") refreshRef.current(true);
      },
      ready ? 300_000 : 60_000,
    );
    return () => window.clearInterval(timer);
  }, [ready]);

  const refresh = React.useCallback(() => refreshRef.current(true), []);
  const refreshInbox = React.useCallback(() => refreshRef.current(false), []);
  return { inbox, loading, ready, error, refresh, refreshInbox, changeRevision };
}
