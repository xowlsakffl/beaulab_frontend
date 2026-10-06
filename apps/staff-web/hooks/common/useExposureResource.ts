"use client";

import { useCallback, useEffect, useState } from "react";
import { isApiSuccess } from "@beaulab/types";
import { api } from "@/lib/common/api";
import { apiErrorMessage } from "@/lib/common/exposure";

export function useExposureResource<T>(path: string | null, refreshIntervalMs = 0) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ path: string | null; revision: number; data: T | null; error: string | null }>({
    path: null,
    revision: -1,
    data: null,
    error: null,
  });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    void api
      .get<T>(path, undefined, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({
          path,
          revision,
          data: isApiSuccess(response) ? response.data : previous.path === path ? previous.data : null,
          error: isApiSuccess(response) ? null : apiErrorMessage(response.error),
        }));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setState((previous) => ({
            path,
            revision,
            data: previous.path === path ? previous.data : null,
            error: error instanceof Error ? error.message : "조회하지 못했습니다.",
          }));
      });
    return () => controller.abort();
  }, [path, revision]);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const loading = path !== null && (state.path !== path || state.revision !== revision);
  useEffect(() => {
    if (!path || refreshIntervalMs <= 0 || loading) return;
    const refreshVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const timer = window.setInterval(refreshVisible, refreshIntervalMs);
    document.addEventListener("visibilitychange", refreshVisible);
    window.addEventListener("focus", refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
      window.removeEventListener("focus", refreshVisible);
    };
  }, [path, refreshIntervalMs, loading, refresh]);
  return {
    data: state.path === path ? state.data : null,
    error: state.path === path ? state.error : null,
    loading,
    refresh,
  };
}
