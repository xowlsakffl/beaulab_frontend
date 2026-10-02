"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { api } from "@/lib/common/api";
import type { AdminNotesCardItem } from "@/components/common/AdminNotesCard";

export function useAdminNotes<T extends AdminNotesCardItem>(targetType: string, targetId: number) {
  const [notes, setNotes] = React.useState<T[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const controllerRef = React.useRef<AbortController | null>(null);
  const generation = React.useRef(0);
  const activeTarget = React.useRef("");

  React.useLayoutEffect(() => {
    generation.current += 1;
    activeTarget.current = `${targetType}:${targetId}`;
    setNotes([]);
    setError(null);
    setLoading(Number.isSafeInteger(targetId) && targetId > 0);
    return () => {
      generation.current += 1;
      activeTarget.current = "";
      controllerRef.current?.abort();
    };
  }, [targetType, targetId]);

  const refresh = React.useCallback(async () => {
    if (activeTarget.current !== `${targetType}:${targetId}`) return;
    if (!Number.isSafeInteger(targetId) || targetId <= 0) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const version = generation.current;
    const isCurrent = () => !controller.signal.aborted && generation.current === version;
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<T[]>(
        "/notes",
        {
          target_type: targetType,
          target_id: targetId,
        },
        { signal: controller.signal },
      );
      if (!isCurrent()) return;
      if (!isApiSuccess(response)) {
        setError(response.error.message || "관리자 메모를 불러오지 못했습니다.");
        return;
      }
      setNotes(response.data);
    } catch {
      if (isCurrent()) setError("관리자 메모를 불러오는 중 오류가 발생했습니다.");
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [targetType, targetId]);

  return { notes, loading, error, refresh };
}
