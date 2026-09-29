import React from "react";
import { Pagination, SpinnerBlock, StatusValueBadge, type DataTableMeta } from "@beaulab/ui-admin";

import { LoadErrorState } from "@/components/common/LoadErrorState";
import type { HospitalChatbotConsultationRow } from "@/lib/hospital-chatbot/consultations";

type HospitalChatbotConsultationListProps = {
  rows: HospitalChatbotConsultationRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  selectedId: number | null;
  onSelect: (row: HospitalChatbotConsultationRow) => void;
  onGoPage: (page: number) => void;
};

/**
 * 한 줄에 실을 시각.
 *
 * 대기 중이면 얼마나 기다렸는지가 요청 시각보다 급하다. 나머지는 마지막으로
 * 상태가 바뀐 때를 보여 준다.
 */
function trailingLabel(row: HospitalChatbotConsultationRow): { text: string; urgent: boolean } {
  if (row.status === "WAITING") return { text: `${row.waitingLabel} 대기`, urgent: true };
  if (row.status === "CONNECTED") return { text: row.connectedAt, urgent: false };
  return { text: row.closedAt, urgent: false };
}

function ListItem({
  row,
  selected,
  onSelect,
}: {
  row: HospitalChatbotConsultationRow;
  selected: boolean;
  onSelect: (row: HospitalChatbotConsultationRow) => void;
}) {
  const trailing = trailingLabel(row);

  return (
    <li>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        className={`flex w-full flex-col gap-1.5 border-l-[3px] px-4 py-3 text-left transition ${
          selected
            ? "border-l-brand-500 bg-brand-50/60"
            : row.status === "WAITING"
              ? "border-l-amber-400 bg-amber-50/40 hover:bg-amber-50"
              : "border-l-transparent hover:bg-gray-50"
        }`}
        onClick={() => onSelect(row)}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate font-semibold text-gray-800">{row.hospitalName}</span>
          <StatusValueBadge label={row.statusLabel} color={row.statusColor} />
        </div>

        <div className="flex items-center justify-between gap-2 text-theme-xs text-gray-500">
          <span className="min-w-0 truncate">
            {row.requesterName}
            {row.assignedStaffName !== "-" ? ` · 담당 ${row.assignedStaffName}` : ""}
          </span>
          <span className={`flex-none ${trailing.urgent ? "font-semibold text-amber-700" : ""}`}>{trailing.text}</span>
        </div>

        {/* 무엇을 보다 불렀는지가 어느 상담부터 잡을지를 가른다. */}
        {row.contextQna ? (
          <p className="truncate text-theme-xs text-gray-400">Q. {row.contextQna.question}</p>
        ) : null}

        {row.closeReason ? (
          <p
            className={`text-theme-xs ${
              row.closeReason === "대기 시간 초과" ? "font-medium text-error-600" : "text-gray-400"
            }`}
          >
            {row.closeReason}
          </p>
        ) : null}
      </button>
    </li>
  );
}

/** 왼쪽 목록. 한 줄이 상담 하나이고, 누르면 오른쪽에 대화가 열린다. */
export function HospitalChatbotConsultationList({
  rows,
  meta,
  loading,
  refreshing,
  error,
  selectedId,
  onSelect,
  onGoPage,
}: HospitalChatbotConsultationListProps) {
  if (loading) return <SpinnerBlock className="flex-1" label="상담 목록 불러오는 중" />;

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <LoadErrorState title="상담 목록을 불러오지 못했습니다" message={error} />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-gray-400">
        조건에 맞는 상담이 없습니다.
      </div>
    );
  }

  const totalPages = meta ? Math.max(1, meta.last_page) : 1;

  return (
    <>
      <ul className={`min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto ${refreshing ? "opacity-70" : ""}`}>
        {rows.map((row) => (
          <ListItem key={row.id} row={row} selected={row.id === selectedId} onSelect={onSelect} />
        ))}
      </ul>

      {totalPages > 1 && meta ? (
        <div className="flex flex-none items-center justify-between border-t border-gray-200 px-3 py-2">
          <span className="text-theme-xs text-gray-500">총 {meta.total}건</span>
          <Pagination
            currentPage={meta.current_page}
            totalPages={totalPages}
            onPageChange={onGoPage}
            disabled={refreshing}
          />
        </div>
      ) : null}
    </>
  );
}
