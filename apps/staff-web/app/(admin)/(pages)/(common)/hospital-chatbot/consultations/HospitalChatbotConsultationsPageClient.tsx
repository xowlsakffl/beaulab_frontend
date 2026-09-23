"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { isApiSuccess } from "@beaulab/types";
import { Button, useGlobalAlert, type DataTableMeta } from "@beaulab/ui-admin";

import { HospitalChatbotConsultationTable } from "@/components/hospital-chatbot/consultations/HospitalChatbotConsultationTable";
import { useListData } from "@/hooks/common/useListData";
import { api } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { realtime } from "@/lib/common/realtime";
import {
  ACTIVE_CONSULTATION_STATUSES,
  buildHospitalChatbotConsultationQuery,
  normalizeHospitalChatbotConsultation,
  type HospitalChatbotConsultationApiItem,
  type HospitalChatbotConsultationRow,
  type HospitalChatbotConsultationStatus,
} from "@/lib/hospital-chatbot/consultations";

/** 실시간 구독은 Phase 4에서 붙인다. 그때까지는 짧은 주기 폴링으로 목록을 갱신한다. */
const POLL_INTERVAL_MS = 10_000;

const STATUS_TABS: { key: string; label: string; statuses: HospitalChatbotConsultationStatus[] }[] = [
  { key: "active", label: "대기·진행", statuses: ACTIVE_CONSULTATION_STATUSES },
  { key: "waiting", label: "대기만", statuses: ["WAITING"] },
  { key: "connected", label: "진행만", statuses: ["CONNECTED"] },
  // 대기 시간 초과로 자동 취소된 건을 상담원이 확인할 수 있어야 한다.
  { key: "closed", label: "종료·취소", statuses: ["ENDED", "CANCELED"] },
];

export default function HospitalChatbotConsultationsPageClient() {
  const router = useRouter();
  const { showAlert } = useGlobalAlert();
  const [tabKey, setTabKey] = React.useState(STATUS_TABS[0].key);
  const [page, setPage] = React.useState(1);
  const [pendingId, setPendingId] = React.useState<number | null>(null);
  // 구독 콜백이 최신 값을 보되 effect를 다시 돌리지는 않게 한다.
  const pendingIdRef = React.useRef<number | null>(null);
  pendingIdRef.current = pendingId;

  const currentStaffId = React.useMemo(() => {
    const id = getSession()?.profile?.id;
    if (typeof id === "number") return id;
    const parsed = Number(id);
    return Number.isFinite(parsed) ? parsed : null;
  }, []);

  const statuses = React.useMemo(
    () => STATUS_TABS.find((tab) => tab.key === tabKey)?.statuses ?? ACTIVE_CONSULTATION_STATUSES,
    [tabKey],
  );

  const query = React.useMemo(
    () => buildHospitalChatbotConsultationQuery({ status: statuses, page }),
    [page, statuses],
  );

  const fetchRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<HospitalChatbotConsultationApiItem[]>(
      "/hospital-chatbot/consultations",
      nextQuery,
      { signal, latestKey: "hospital-chatbot:consultations:list" },
    );

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "상담 목록 조회에 실패했습니다.");
    }

    const meta = response.meta as DataTableMeta | null;
    return {
      rows: response.data.map(normalizeHospitalChatbotConsultation),
      meta: meta
        ? {
            current_page: meta.current_page,
            per_page: meta.per_page,
            total: meta.total,
            last_page: meta.last_page,
          }
        : null,
    };
  }, []);

  const { rows, meta, error, loading, refreshing, fetchList } = useListData({
    cacheNamespace: "hospital-chatbot-consultations",
    query,
    fetchRows,
    errorMessage: "상담 목록 조회 중 오류가 발생했습니다.",
  });

  const refresh = React.useCallback(() => {
    void fetchList(true);
  }, [fetchList]);

  // 대기 목록 실시간 구독. 새 요청과 상태 변화가 오면 목록을 다시 읽는다.
  // 행 단위로 끼워 넣지 않는 이유는 필터·정렬·페이지가 서버 쪽 규칙이기 때문이다.
  React.useEffect(() => {
    const echo = realtime();
    if (!echo) return;

    const name = "hospital-chatbot.queue";
    echo.private(name).listen(".hospital-chatbot.queue.changed", () => {
      if (pendingIdRef.current === null) refresh();
    });

    return () => {
      echo.leave(name);
    };
  }, [refresh]);

  // 실시간이 끊겨 있어도 목록이 멈추지 않게 받쳐 준다.
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      if (pendingIdRef.current === null && !document.hidden) refresh();
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [refresh]);

  const runAction = React.useCallback(
    async (row: HospitalChatbotConsultationRow, action: "claim" | "end") => {
      setPendingId(row.id);

      try {
        const response = await api.post(`/hospital-chatbot/consultations/${row.id}/${action}`, {});

        if (!isApiSuccess(response)) {
          showAlert({
            variant: "error",
            title: action === "claim" ? "상담 연결 실패" : "상담 종료 실패",
            message:
              response.error.message ||
              (action === "claim" ? "상담을 연결하지 못했습니다." : "상담을 종료하지 못했습니다."),
          });
          return;
        }

        showAlert({
          variant: "success",
          title: action === "claim" ? "상담 연결 완료" : "상담 종료 완료",
          message:
            action === "claim"
              ? `${row.hospitalName}의 상담을 연결했습니다.`
              : `${row.hospitalName}의 상담을 종료했습니다.`,
        });
      } catch {
        showAlert({
          variant: "error",
          title: "요청 처리 실패",
          message: "요청을 처리하는 중 오류가 발생했습니다.",
        });
      } finally {
        setPendingId(null);
        // 성공이든 실패든 서버 상태를 다시 읽는다. 실패는 대개 다른 상담원이 먼저 가져간 경우다.
        refresh();
      }
    },
    [refresh, showAlert],
  );

  const claim = React.useCallback(
    (row: HospitalChatbotConsultationRow) => void runAction(row, "claim"),
    [runAction],
  );

  const end = React.useCallback((row: HospitalChatbotConsultationRow) => void runAction(row, "end"), [runAction]);

  const waitingCount = React.useMemo(() => rows.filter((row) => row.status === "WAITING").length, [rows]);

  // rows는 한 페이지 분량이다. 뒤에 더 있으면 "이 페이지" 기준임을 밝힌다.
  const waitingLabel = React.useMemo(() => {
    if (waitingCount === 0) return null;
    const hasMorePages = (meta?.last_page ?? 1) > 1;
    return hasMorePages ? `이 페이지 대기 ${waitingCount}건` : `대기 ${waitingCount}건`;
  }, [meta, waitingCount]);

  const timedOutCount = React.useMemo(
    () => rows.filter((row) => row.closeReason === "대기 시간 초과").length,
    [rows],
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
        병원 관리자가 요청한 상담원 연결 목록입니다. 실시간 갱신은 아직 없어 {POLL_INTERVAL_MS / 1000}초마다 새로
        불러옵니다. 연결은 먼저 누른 상담원 한 명만 성공합니다. 아무도 연결하지 않은 요청은 30분 뒤 자동으로
        취소되며, 종료·취소 탭에서 사유를 확인할 수 있습니다.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                tab.key === tabKey ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
              onClick={() => {
                setTabKey(tab.key);
                setPage(1);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {waitingLabel ? <span className="text-sm font-semibold text-amber-700">{waitingLabel}</span> : null}
          {timedOutCount > 0 ? (
            <span className="text-sm font-semibold text-error-600">대기 시간 초과 {timedOutCount}건</span>
          ) : null}
          <Button type="button" variant="outline" size="sm" disabled={refreshing} onClick={refresh}>
            {refreshing ? "새로고침 중..." : "새로고침"}
          </Button>
        </div>
      </div>

      <HospitalChatbotConsultationTable
        rows={rows}
        meta={meta}
        loading={loading}
        refreshing={refreshing}
        error={error}
        currentStaffId={currentStaffId}
        pendingId={pendingId}
        onGoPage={setPage}
        onClaim={claim}
        onEnd={end}
        onRowClick={(row) => router.push(`/hospital-chatbot/consultations/${row.id}`)}
      />
    </div>
  );
}
