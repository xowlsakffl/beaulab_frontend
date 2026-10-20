"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useStaffNotifications } from "@/components/notification/NotificationProvider";
import { getSession, subscribeStaffSession } from "@/lib/common/auth/session";
import { getUnreadNotificationTargets } from "@/lib/notification/api";
import type { NotificationTarget } from "@/lib/notification/types";

type RowTarget<T> = string | ((row: T) => NotificationTarget | null);

function permissionSnapshot() {
  const session = getSession();
  return JSON.stringify([session?.profile.id ?? null, [...(session?.auth?.permissions ?? [])].sort()]);
}

function targetKey(target: NotificationTarget) {
  return `${target.target_type}:${target.target_id}`;
}

function useUnreadNotificationCounts<T extends { id: number | string }>(rows: readonly T[], target: RowTarget<T>) {
  const { staffId, changeRevision } = useStaffNotifications();
  const permissions = useSyncExternalStore(subscribeStaffSession, permissionSnapshot, () => "");
  const sessionKey = `${staffId}:${permissions}`;
  const getTarget = useCallback(
    (row: T): NotificationTarget | null =>
      typeof target === "string" ? { target_type: target, target_id: Number(row.id) } : target(row),
    [target],
  );
  const targets = new Map<string, NotificationTarget>();
  for (const row of rows) {
    const item = getTarget(row);
    if (item && Number.isSafeInteger(item.target_id) && item.target_id > 0) targets.set(targetKey(item), item);
  }
  const targetsKey = JSON.stringify([...targets.values()].sort((a, b) => targetKey(a).localeCompare(targetKey(b))));
  const [state, setState] = useState<{ sessionKey: string; counts: Map<string, number> }>({
    sessionKey: "",
    counts: new Map(),
  });

  useEffect(() => {
    const requested = JSON.parse(targetsKey) as NotificationTarget[];
    if (!staffId || !requested.length) return;
    const controller = new AbortController();
    void (async () => {
      const counts = new Map<string, number>();
      // 상담의 무한 목록도 서버의 요청당 100개 제한을 지킨다.
      for (let offset = 0; offset < requested.length; offset += 100) {
        const result = await getUnreadNotificationTargets(requested.slice(offset, offset + 100), controller.signal);
        if (controller.signal.aborted) return;
        for (const item of result) counts.set(targetKey(item), item.unread_count);
      }
      if (!controller.signal.aborted) setState({ sessionKey, counts });
    })().catch(() => {
      // 일시 실패 시 같은 직원의 마지막 값을 유지하고 공통 알림 갱신 때 재조회한다.
    });
    return () => controller.abort();
  }, [targetsKey, staffId, sessionKey, changeRevision]);

  return useCallback(
    (row: T) => {
      const item = getTarget(row);
      return state.sessionKey === sessionKey && item ? (state.counts.get(targetKey(item)) ?? 0) : 0;
    },
    [getTarget, state, sessionKey],
  );
}

export function useUnreadNotificationRows<T extends { id: number | string }>(rows: readonly T[], target: RowTarget<T>) {
  const count = useUnreadNotificationCounts(rows, target);
  return useCallback((row: T) => (count(row) > 0 ? "bg-brand-25 hover:bg-brand-50" : undefined), [count]);
}

export function useUnreadNotificationCount(target: NotificationTarget) {
  const row = { id: target.target_id };
  const count = useUnreadNotificationCounts([row], target.target_type);
  return count(row);
}
