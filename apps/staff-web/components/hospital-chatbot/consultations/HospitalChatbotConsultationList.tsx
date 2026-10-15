import React from "react";
import { Building2, RefreshCw, SpinnerBlock, StatusValueBadge } from "@beaulab/ui-admin";
import { formatWaitingDuration, type HospitalChatbotConsultationRow } from "@/lib/hospital-chatbot/consultations";
import { useHospitalChatbotPresence } from "@/hooks/hospital-chatbot/useHospitalChatbotPresence";
import { useUnreadNotificationRows } from "@/hooks/notification/useUnreadNotificationRows";

type Props = {
  rows: HospitalChatbotConsultationRow[];
  hasMore: boolean;
  changed: boolean;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  selectedId: number | null;
  listRef: React.RefObject<HTMLDivElement | null>;
  onSelect: (row: HospitalChatbotConsultationRow) => void;
  onLoadMore: () => void;
  onRefresh: () => void;
  onScroll: (top: number) => void;
};

function relativeTime(value: string | null | undefined, now: number): string {
  if (!value) return "";
  const minutes = Math.max(0, Math.floor((now - Date.parse(value)) / 60000));
  if (!Number.isFinite(minutes)) return "";
  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 전`;
  return `${Math.floor(minutes / 1440)}일 전`;
}

function ListItem({
  row,
  selected,
  unreadClassName,
  onSelect,
  now,
}: {
  row: HospitalChatbotConsultationRow;
  selected: boolean;
  unreadClassName: string | undefined;
  now: number;
  onSelect: Props["onSelect"];
}) {
  const ref = React.useRef<HTMLLIElement>(null);
  const [visible, setVisible] = React.useState(false);
  const [failedLogo, setFailedLogo] = React.useState<string | null>(null);
  React.useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const online = useHospitalChatbotPresence(row.hospitalId, visible);
  return (
    <li ref={ref}>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        className={`flex min-h-28 w-full items-center gap-3.5 px-4 py-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none focus-visible:ring-inset ${selected ? "bg-brand-50" : unreadClassName ?? "hover:bg-gray-50"}`}
        onClick={() => onSelect(row)}
      >
        <span className="relative block size-14 shrink-0">
          <span className="flex size-full items-center justify-center overflow-hidden rounded-full border border-gray-100 bg-gray-50">
            {row.logoUrl && failedLogo !== row.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- 서버 미디어 URL
              <img
                src={row.logoUrl}
                alt=""
                className="size-full object-cover"
                onError={() => setFailedLogo(row.logoUrl ?? null)}
              />
            ) : (
              <Building2 className="size-6 text-gray-400" />
            )}
          </span>
          {online !== null && (
            <span
              role="img"
              aria-label={online ? "병의원관리자 온라인" : "병의원관리자 오프라인"}
              title={online ? "병의원관리자 탭을 보고 있습니다" : "병의원관리자 탭이 비활성 상태입니다"}
              className={`absolute right-0 bottom-0 size-3.5 rounded-full border-2 border-white ${online ? "bg-success-500" : "bg-gray-300"}`}
            />
          )}
        </span>
        <span className="block min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-gray-800">{row.hospitalName}</span>
            <span
              className="shrink-0 text-[11px] text-gray-400"
              title={row.lastActivityAt ? new Date(row.lastActivityAt).toLocaleString("ko-KR") : undefined}
            >
              {relativeTime(row.lastActivityAt, now)}
            </span>
          </span>
          {(row.unreadCount ?? 0) > 0 ? (
            <span
              className="float-right mt-1 ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[11px] leading-5 font-semibold text-white"
              aria-label={`미확인 메시지 ${row.unreadCount}개`}
            >
              {row.unreadCount! > 99 ? "99+" : row.unreadCount}
            </span>
          ) : null}
          <span className="mt-1.5 block truncate text-sm leading-5 text-gray-500">
            {row.lastMessage || "상담을 요청했습니다"}
          </span>
          <span className="mt-2 flex min-h-6 items-center justify-between gap-2">
            <span className="min-w-0 truncate text-xs text-gray-400">
              {row.status === "WAITING"
                ? `${row.requestedAtRaw ? formatWaitingDuration(Math.max(0, (now - Date.parse(row.requestedAtRaw)) / 1000)) : row.waitingLabel} 대기`
                : row.assignedStaffName !== "-"
                  ? `담당자: ${row.assignedStaffName}`
                  : ""}
            </span>
            <span className="ml-auto shrink-0">
              <StatusValueBadge label={row.statusLabel} color={row.statusColor} />
            </span>
          </span>
        </span>
      </button>
    </li>
  );
}

export function HospitalChatbotConsultationList({
  rows,
  hasMore,
  changed,
  loading,
  refreshing,
  error,
  selectedId,
  listRef,
  onSelect,
  onLoadMore,
  onRefresh,
  onScroll,
}: Props) {
  const unreadRowClass = useUnreadNotificationRows(rows, "hospital_chatbot_consultation");
  const sentinel = React.useRef<HTMLDivElement>(null);
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 30_000);
    return () => clearInterval(timer);
  }, []);
  React.useEffect(() => {
    if (!hasMore || changed || refreshing || error || loading) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onLoadMore();
      },
      { root: listRef.current, rootMargin: "120px" },
    );
    if (sentinel.current) observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore, changed, refreshing, error, loading, onLoadMore, listRef]);
  return (
    <div
      ref={listRef}
      className="flex min-h-0 flex-1 flex-col overflow-y-auto"
      onScroll={(event) => onScroll(event.currentTarget.scrollTop)}
    >
      {changed && (
        <div className="sticky top-0 z-10 flex justify-center border-b border-gray-100 bg-white/95 px-4 py-2">
          <button
            type="button"
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
            onClick={onRefresh}
          >
            <RefreshCw aria-hidden="true" className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
            목록 새로고침
          </button>
        </div>
      )}
      {loading ? (
        <SpinnerBlock className="min-h-0 flex-1" label="상담 목록 불러오는 중" />
      ) : (
        <>
          <ul className="shrink-0 divide-y divide-gray-100">
            {rows.map((row) => (
              <ListItem
                now={now}
                key={row.id}
                row={row}
                selected={selectedId === row.id}
                unreadClassName={unreadRowClass(row)}
                onSelect={onSelect}
              />
            ))}
          </ul>
          {!rows.length && !error && !refreshing && (
            <p className="flex flex-1 items-center justify-center p-6 text-center text-sm text-gray-400">
              조건에 맞는 상담이 없습니다.
            </p>
          )}
          {error && (
            <div role="alert" className="p-4 text-center text-xs text-error-500">
              {error}
              <button onClick={rows.length && hasMore && !changed ? onLoadMore : onRefresh} className="ml-2 underline">
                다시 시도
              </button>
            </div>
          )}
          {refreshing && (
            <SpinnerBlock className={rows.length ? "shrink-0 py-5" : "min-h-0 flex-1"} label="상담 목록 불러오는 중" />
          )}
          <div ref={sentinel} className="h-1 shrink-0" />
        </>
      )}
    </div>
  );
}
