"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import type { DataTableMeta } from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import type { AdminNotesCardItem } from "@/components/common/AdminNotesCard";

export function useAdminNotes<T extends AdminNotesCardItem>(targetType: string, targetId: number) {
  const [notes, setNotes] = React.useState<T[]>([]);
  const [meta, setMeta] = React.useState<DataTableMeta | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const controllerRef = React.useRef<AbortController | null>(null);
  const generation = React.useRef(0);
  const activeTarget = React.useRef("");

  React.useLayoutEffect(() => {
    generation.current += 1;
    activeTarget.current = `${targetType}:${targetId}`;
    setNotes([]);
    setMeta(null);
    setPage(1);
    setError(null);
    setLoading(Number.isSafeInteger(targetId) && targetId > 0);
    return () => {
      generation.current += 1;
      activeTarget.current = "";
      controllerRef.current?.abort();
    };
  }, [targetType, targetId]);

  const loadPage = React.useCallback(
    async (nextPage: number) => {
      if (activeTarget.current !== `${targetType}:${targetId}`) return;
      if (!Number.isSafeInteger(targetId) || targetId <= 0) return;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const version = generation.current;
      const isCurrent = () => !controller.signal.aborted && generation.current === version;
      setLoading(true);
      setPage(nextPage);
      setError(null);
      try {
        const response = await api.get<T[]>(
          "/notes",
          {
            target_type: targetType,
            target_id: targetId,
            page: nextPage,
            per_page: 10,
          },
          { signal: controller.signal },
        );
        if (!isCurrent()) return;
        if (!isApiSuccess(response)) {
          setError(response.error.message || "관리자 메모를 불러오지 못했습니다.");
          return;
        }
        setNotes(response.data);
        setMeta((response.meta as DataTableMeta | null) ?? null);
      } catch {
        if (isCurrent()) setError("관리자 메모를 불러오는 중 오류가 발생했습니다.");
      } finally {
        if (isCurrent()) setLoading(false);
      }
    },
    [targetType, targetId],
  );

  const refresh = React.useCallback(() => loadPage(1), [loadPage]);
  const changePage = React.useCallback(
    (nextPage: number) => {
      if (Number.isSafeInteger(nextPage) && nextPage > 0) void loadPage(nextPage);
    },
    [loadPage],
  );

  return { notes, meta, page, setPage: changePage, loading, error, refresh };
}
