"use client";
import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { api, isApiRequestCanceledError } from "@/lib/common/api";
import { subscribeHospitalChatbotQueue } from "@/lib/hospital-chatbot/queue-subscription";
import {
  normalizeHospitalChatbotConsultation,
  type HospitalChatbotConsultationApiItem,
  type HospitalChatbotConsultationRow,
} from "@/lib/hospital-chatbot/consultations";
import type { HospitalChatbotManageTabKey } from "@/lib/hospital-chatbot/consultation-manage";

type FeedMeta = { next_cursor: string | null; status_counts: Record<HospitalChatbotManageTabKey, number> };

export function useHospitalChatbotFeed(query: Record<string, string | number>) {
  const key = JSON.stringify({ ...query, page: 1 });
  const [rows, setRows] = React.useState<HospitalChatbotConsultationRow[]>([]);
  const [meta, setMeta] = React.useState<FeedMeta | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [changed, setChanged] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const atTop = React.useRef(true);
  const cursor = React.useRef<string | null>(null);
  const request = React.useRef<AbortController | null>(null);
  const pending = React.useRef(false);
  const revision = React.useRef(0);
  const dirty = React.useRef(false);
  const readRevision = React.useRef(0);
  const recentReads = React.useRef(new Map<number, { revision: number; count: number }>());

  const fetchList = React.useCallback(
    async (append = false) => {
      if (append && (pending.current || !cursor.current || dirty.current)) return;
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      pending.current = true;
      const startedRevision = revision.current;
      const startedReadRevision = readRevision.current;
      setRefreshing(true);
      setError(null);
      try {
        const response = await api.get<HospitalChatbotConsultationApiItem[]>(
          "/hospital-chatbot/consultations",
          { ...JSON.parse(key), feed: 1, per_page: 20, ...(append ? { cursor: cursor.current } : {}) },
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(response.error.message || "상담 목록을 불러오지 못했습니다.");
        const next = response.data.map((item) => {
          const row = normalizeHospitalChatbotConsultation(item);
          const read = recentReads.current.get(row.id);
          // 조회 도중 읽음 처리가 끝났다면 이전 스냅샷의 숫자로 되돌리지 않는다.
          return read && read.revision > startedReadRevision ? { ...row, unreadCount: read.count } : row;
        });
        const nextMeta = response.meta as FeedMeta;
        setRows((current) =>
          append ? [...new Map([...current, ...next].map((row) => [row.id, row])).values()] : next,
        );
        setMeta(nextMeta);
        cursor.current = nextMeta.next_cursor;
        dirty.current = revision.current !== startedRevision;
        setChanged(dirty.current);
      } catch (failure) {
        if (!controller.signal.aborted && !isApiRequestCanceledError(failure))
          setError(failure instanceof Error ? failure.message : "상담 목록 조회에 실패했습니다.");
      } finally {
        if (request.current === controller && !controller.signal.aborted) {
          pending.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [key],
  );

  React.useEffect(() => {
    cursor.current = null;
    dirty.current = false;
    atTop.current = true;
    setRows([]);
    setMeta(null);
    setLoading(true);
    setChanged(false);
    void fetchList();
    return () => request.current?.abort();
  }, [fetchList]);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      revision.current += 1;
      dirty.current = true;
      if (!atTop.current || pending.current) {
        setChanged(true);
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => void fetchList(), 250);
    };
    const stop = subscribeHospitalChatbotQueue(update, setReady);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [fetchList]);

  React.useEffect(() => {
    if (ready) return;
    const timer = setInterval(() => {
      if (document.hidden || pending.current) return;
      if (atTop.current) void fetchList();
      else {
        dirty.current = true;
        setChanged(true);
      }
    }, 10_000);
    return () => clearInterval(timer);
  }, [ready, fetchList]);

  React.useEffect(() => {
    const resume = () => {
      if (document.hidden || pending.current) return;
      if (atTop.current) void fetchList();
      else {
        dirty.current = true;
        setChanged(true);
      }
    };
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [fetchList]);

  React.useEffect(() => {
    const read = (event: Event) => {
      const detail = (event as CustomEvent<{ id: number; count: number }>).detail;
      recentReads.current.set(detail.id, { revision: ++readRevision.current, count: detail.count });
      setRows((current) => current.map((row) => (row.id === detail.id ? { ...row, unreadCount: detail.count } : row)));
    };
    window.addEventListener("hospital-chatbot:read", read);
    return () => window.removeEventListener("hospital-chatbot:read", read);
  }, []);

  const refresh = React.useCallback(() => {
    atTop.current = true;
    void fetchList();
  }, [fetchList]);
  return {
    rows,
    meta,
    loading,
    refreshing,
    error,
    changed,
    refresh,
    loadMore: () => void fetchList(true),
    onScroll: (top: number) => {
      atTop.current = top < 24;
    },
  };
}
