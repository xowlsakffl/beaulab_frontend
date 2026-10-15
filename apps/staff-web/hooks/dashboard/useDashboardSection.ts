"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isApiSuccess } from "@beaulab/types";
import { api, isApiRequestCanceledError, NAVIGATION_BADGE_REFRESH_EVENT } from "@/lib/common/api";
import { getSession, subscribeStaffSession } from "@/lib/common/auth/session";

function sessionKey() {
  const session = getSession();
  return session ? `${session.profile.id}:${[...(session.auth?.permissions ?? [])].sort().join(",")}` : "";
}

export function useDashboardSection<T>(section: "work" | "metrics" | "wallet", startDate?: string, endDate?: string) {
  const identity = useSyncExternalStore(subscribeStaffSession, sessionKey, () => "");
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ identity: string; data: T | null; busy: boolean; error: string | null }>({
    identity: "",
    data: null,
    busy: true,
    error: null,
  });
  const busy = useRef(false);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!identity) return;
    let active = true;
    const controller = new AbortController();
    busy.current = true;
    setState((current) => ({
      identity,
      data: current.identity === identity ? current.data : null,
      busy: true,
      error: null,
    }));
    void (async () => {
      try {
        const response = await api.get<T>(
          "/dashboard",
          {
            section,
            ...(section === "metrics" ? { start_date: startDate, end_date: endDate, include_wallet: 0 } : {}),
          },
          { signal: controller.signal },
        );
        if (!isApiSuccess(response)) {
          if (active && ["FORBIDDEN", "UNAUTHORIZED"].includes(response.error.code)) {
            setState({ identity, data: null, busy: false, error: response.error.message });
            return;
          }
          throw new Error(response.error.message || "대시보드를 불러오지 못했습니다.");
        }
        if (active) setState({ identity, data: response.data, busy: false, error: null });
      } catch (error) {
        if (!active || isApiRequestCanceledError(error)) return;
        setState((current) => ({
          ...current,
          busy: false,
          error: error instanceof Error ? error.message : "대시보드를 불러오지 못했습니다.",
        }));
      } finally {
        if (active) busy.current = false;
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
  }, [identity, section, startDate, endDate, revision]);

  useEffect(() => {
    if (section !== "work") return;
    const refreshVisible = () => {
      if (!document.hidden && !busy.current) refresh();
    };
    const interval = window.setInterval(refreshVisible, 60_000);
    window.addEventListener("focus", refreshVisible);
    window.addEventListener(NAVIGATION_BADGE_REFRESH_EVENT, refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshVisible);
      window.removeEventListener(NAVIGATION_BADGE_REFRESH_EVENT, refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [section, refresh]);

  const current = state.identity === identity ? state : { data: null, busy: true, error: null };
  return {
    data: current.data,
    loading: current.busy && !current.data,
    refreshing: current.busy && !!current.data,
    error: current.error,
    refresh,
  };
}
