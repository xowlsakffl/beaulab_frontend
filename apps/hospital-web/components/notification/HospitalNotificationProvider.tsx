"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isApiRequestCanceledError } from "@beaulab/api-client/web";
import { hospitalApi } from "@/lib/common/api";
import { realtime } from "@/lib/common/realtime";
import type { HospitalNotificationInbox } from "@/lib/notification";
import type { NotificationListFilterValue } from "@beaulab/ui-admin";

type State = {
  inbox: HospitalNotificationInbox | null;
  loading: boolean;
  error: string;
  busy: boolean;
  revision: number;
  refresh: () => Promise<void>;
  readAll: () => Promise<void>;
  read: (id: number, signal: AbortSignal) => Promise<void>;
};
const Context = createContext<State | null>(null);

export function HospitalNotificationProvider({
  accountId,
  enabled,
  children,
}: {
  accountId: number | string;
  enabled: boolean;
  children: ReactNode;
}) {
  const [inbox, setInbox] = useState<HospitalNotificationInbox | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const alive = useRef(false);
  const mutation = useRef(false);
  const request = useRef<AbortController | null>(null);
  const lastId = useRef<number | null>(null);
  const refresh = useCallback(async () => {
    if (!enabled || !alive.current) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const result = await hospitalApi.get<HospitalNotificationInbox>(
        "/notifications",
        { page: 1 },
        { signal: controller.signal },
      );
      if (!alive.current || controller.signal.aborted) return;
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      setInbox(result.data);
      setError("");
      setRevision((value) => value + 1);
      if (lastId.current !== null && result.data.through_id > lastId.current)
        window.dispatchEvent(new Event("hospital-profile-reviewed"));
      lastId.current = result.data.through_id;
    } catch (cause) {
      if (alive.current && !controller.signal.aborted && !isApiRequestCanceledError(cause))
        setError("알림을 불러오지 못했습니다.");
    } finally {
      if (alive.current && !controller.signal.aborted) setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    alive.current = true;
    if (!enabled) {
      setInbox(null);
      setLoading(false);
      return () => {
        alive.current = false;
      };
    }
    void refresh();
    const visibleRefresh = () => {
      if (document.visibilityState === "visible" && !mutation.current) void refresh();
    };
    const channelName = `hospital-account.${accountId}`;
    const echo = realtime();
    const channel = echo?.private(channelName);
    channel?.listen(".notification.inbox.updated", visibleRefresh);
    channel?.subscribed(visibleRefresh);
    const timer = window.setInterval(visibleRefresh, 30_000);
    window.addEventListener("focus", visibleRefresh);
    document.addEventListener("visibilitychange", visibleRefresh);
    const broadcast = new BroadcastChannel(`hospital:${accountId}:notifications`);
    broadcast.onmessage = visibleRefresh;
    return () => {
      alive.current = false;
      request.current?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", visibleRefresh);
      document.removeEventListener("visibilitychange", visibleRefresh);
      broadcast.close();
      echo?.leave(channelName);
    };
  }, [accountId, enabled, refresh]);
  const announce = useCallback(() => {
    try {
      const channel = new BroadcastChannel(`hospital:${accountId}:notifications`);
      channel.postMessage("changed");
      channel.close();
    } catch {
      /* 실시간·화면 복귀·주기 조회로도 동기화한다. */
    }
  }, [accountId]);
  const read = useCallback(
    async (id: number, signal: AbortSignal) => {
      const result = await hospitalApi.post(`/notifications/${id}/read`, {}, undefined, { signal });
      if (!alive.current || signal.aborted) return;
      if (!result.success) throw new Error(result.error.message);
      announce();
      await refresh();
    },
    [announce, refresh],
  );
  const readAll = useCallback(async () => {
    if (!inbox || mutation.current) return;
    mutation.current = true;
    request.current?.abort();
    setBusy(true);
    setError("");
    try {
      const result = await hospitalApi.post("/notifications/read-all", { through_id: inbox.through_id });
      if (!alive.current) return;
      if (!result.success) setError(result.error.message);
      else {
        announce();
        await refresh();
      }
    } catch (cause) {
      if (alive.current && !isApiRequestCanceledError(cause)) setError("알림을 읽음 처리하지 못했습니다.");
    } finally {
      mutation.current = false;
      if (alive.current) setBusy(false);
    }
  }, [inbox, announce, refresh]);
  const value = useMemo(
    () => ({ inbox, loading, error, busy, revision, refresh, readAll, read }),
    [inbox, loading, error, busy, revision, refresh, readAll, read],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useHospitalNotifications() {
  const context = useContext(Context);
  if (!context) throw new Error("HospitalNotificationProvider가 필요합니다.");
  return context;
}

export function useHospitalNotificationList(
  page: number,
  unread: boolean,
  enabled = true,
  onPageCorrection?: (page: number) => void,
  filters?: NotificationListFilterValue,
) {
  const { revision } = useHospitalNotifications();
  const [result, setResult] = useState<{ key: string; inbox: HospitalNotificationInbox | null; error: string } | null>(
    null,
  );
  const [retry, setRetry] = useState(0);
  const from = filters?.from ?? "";
  const to = filters?.to ?? "";
  const type = filters?.type ?? "";
  const key = `${page}:${unread}:${from}:${to}:${type}`;
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void hospitalApi
      .get<HospitalNotificationInbox>(
        "/notifications",
        { page, unread: unread ? 1 : 0, ...(from ? { from } : {}), ...(to ? { to } : {}), ...(type ? { type } : {}) },
        { signal: controller.signal },
      )
      .then((response) => {
        if (controller.signal.aborted) return;
        if (response.success) {
          if (page > response.data.meta.last_page && onPageCorrection) {
            onPageCorrection(Math.max(1, response.data.meta.last_page));
            return;
          }
          setResult({ key, inbox: response.data, error: "" });
        } else setResult({ key, inbox: null, error: response.error.message });
      })
      .catch((cause) => {
        if (!controller.signal.aborted && !isApiRequestCanceledError(cause))
          setResult({ key, inbox: null, error: "알림을 불러오지 못했습니다." });
      });
    return () => controller.abort();
  }, [page, unread, key, enabled, revision, retry, onPageCorrection, from, to, type]);
  const current = result?.key === key ? result : null;
  return {
    inbox: current?.inbox ?? null,
    loading: !current,
    error: current?.error ?? "",
    retry: () => setRetry((value) => value + 1),
  };
}
