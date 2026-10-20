"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Button,
  CheckCheck,
  RefreshCw,
  Spinner,
  NotificationInboxPopover,
  NotificationInboxRow,
  NotificationInboxEmpty,
} from "@beaulab/ui-admin";
import { hospitalApi } from "@/lib/common/api";
import {
  hospitalNotificationView,
  type HospitalNotification,
  type HospitalNotificationInbox,
} from "@/lib/notification";
import { HospitalNotificationDetailModal } from "./HospitalNotificationDetailModal";
import { useHospitalNotificationList, useHospitalNotifications } from "./HospitalNotificationProvider";

export function HospitalNotifications() {
  const { inbox, error, refresh } = useHospitalNotifications();
  const [status, setStatus] = useState<"all" | "unread">("all");
  const [selected, setSelected] = useState<number | null>(null);
  const pathname = usePathname();
  return (
    <>
      <NotificationInboxPopover
        key={pathname}
        count={inbox?.unread_count}
        error={error}
        status={status}
        onStatusChange={setStatus}
        onRefresh={() => void refresh()}
        readAll={<HospitalReadAllButton />}
        renderFeed={(close) => (
          <HospitalNotificationFeed
            key={status}
            unread={status === "unread"}
            onOpen={(id) => {
              close();
              setSelected(id);
            }}
          />
        )}
      />
      {selected !== null && <HospitalNotificationDetailModal id={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function HospitalNotificationFeed({ unread, onOpen }: { unread: boolean; onOpen: (id: number) => void }) {
  const context = useHospitalNotifications();
  const unreadFeed = useHospitalNotificationList(1, true, unread);
  const feed = unread
    ? unreadFeed
    : { inbox: context.inbox, loading: context.loading, error: context.error, retry: () => void context.refresh() };
  const head = feed.inbox;
  const key = `${head?.through_id}:${head?.unread_count}:${head?.rows.map((row) => `${row.id}:${row.read_at}`).join(",")}`;
  const [tail, setTail] = useState<{ key: string; rows: HospitalNotification[]; next: number | null } | null>(null);
  const [requestState, setRequestState] = useState<{ key: string; loading: boolean; error: string } | null>(null);
  const request = useRef<AbortController | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const currentTail = tail?.key === key ? tail : null;
  const next = currentTail ? currentTail.next : head?.next_before_id;
  const loadingMore = requestState?.key === key && requestState.loading;
  const moreError = requestState?.key === key ? requestState.error : "";
  const rows = [...(head?.rows ?? []), ...(currentTail?.rows ?? [])];
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [key],
  );
  const loadNext = useCallback(async () => {
    if (!next || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setRequestState({ key, loading: true, error: "" });
    try {
      const response = await hospitalApi.get<HospitalNotificationInbox>(
        "/notifications",
        { before_id: next, unread: unread ? 1 : 0 },
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      if (!response.success) {
        setRequestState({ key, loading: false, error: response.error.message });
        return;
      }
      setTail((previous) => {
        const existing = previous?.key === key ? previous.rows : [];
        const ids = new Set([...(head?.rows ?? []), ...existing].map((row) => row.id));
        return {
          key,
          rows: [...existing, ...response.data.rows.filter((row) => !ids.has(row.id))],
          next: response.data.next_before_id,
        };
      });
      setRequestState({ key, loading: false, error: "" });
    } catch {
      if (!controller.signal.aborted)
        setRequestState({ key, loading: false, error: "이전 알림을 불러오지 못했습니다." });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [next, key, unread, head]);
  useEffect(() => {
    if (!next || loadingMore || moreError || feed.error || feed.loading || !sentinel.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadNext();
      },
      { root: scroll.current, rootMargin: "0px 0px 100px 0px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [next, loadingMore, moreError, feed.error, feed.loading, loadNext]);
  return (
    <div
      ref={scroll}
      className="max-h-[360px] min-h-0 flex-1 overflow-y-auto overscroll-contain"
      aria-busy={feed.loading || loadingMore}
    >
      {feed.loading && !head ? (
        <div className="flex justify-center py-12">
          <Spinner label="알림 불러오는 중" />
        </div>
      ) : feed.error ? (
        <div className="space-y-3 px-4 py-8 text-center">
          <p role="alert" className="text-sm text-error-500">
            {feed.error}
          </p>
          <Button variant="outline" size="sm" onClick={feed.retry}>
            <RefreshCw />
            다시 불러오기
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <NotificationInboxEmpty />
      ) : (
        <ul className="divide-y divide-gray-100">
          {rows.map((row) => (
            <li key={row.id}>
              <NotificationInboxRow
                compact
                item={hospitalNotificationView(row)}
                disabled={context.busy}
                onClick={() => onOpen(row.id)}
              />
            </li>
          ))}
        </ul>
      )}
      {!feed.loading && !feed.error && (
        <div ref={sentinel} className="flex min-h-2 justify-center px-4 py-2">
          {loadingMore ? (
            <Spinner label="이전 알림 불러오는 중" />
          ) : moreError ? (
            <div className="space-y-2 text-center">
              <p role="alert" className="text-sm text-error-500">
                {moreError}
              </p>
              <Button
                variant="ghost"
                size="icon"
                title="이전 알림 다시 불러오기"
                aria-label="이전 알림 다시 불러오기"
                onClick={() => void loadNext()}
              >
                <RefreshCw />
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function HospitalReadAllButton() {
  const { inbox, busy, loading, error, readAll } = useHospitalNotifications();
  return (
    <Button
      type="button"
      size="filter"
      variant="ghost"
      title="모두 읽음"
      aria-label="모두 읽음"
      disabled={busy || loading || !!error || !inbox?.unread_count}
      onClick={() => void readAll()}
    >
      <CheckCheck aria-hidden="true" className="size-3.5" />
      모두 읽음
    </Button>
  );
}
