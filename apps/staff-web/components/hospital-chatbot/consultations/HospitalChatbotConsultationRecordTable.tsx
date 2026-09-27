import React from "react";
import { DataTable, StatusValueBadge, type DataTableColumn, type DataTableMeta } from "@beaulab/ui-admin";

import type { HospitalChatbotConsultationRow } from "@/lib/hospital-chatbot/consultations";

/**
 * 상담 기록 목록.
 *
 * 대기 목록과 열이 다르다. 여기서는 연결·종료 시각과 상담 시간을 보고,
 * 연결·종료 버튼은 없다. 끝난 상담에 동작 열을 두면 누를 수 없는 칸만 남는다.
 */
function buildColumns(): DataTableColumn<HospitalChatbotConsultationRow>[] {
  const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
  const cellClass = "px-3 py-4 text-start align-middle";

  return [
    {
      key: "id",
      header: "ID",
      headerClassName: `${headerClass} w-[72px]`,
      cellClassName: `${cellClass} text-gray-500`,
      render: (row) => row.id,
    },
    {
      key: "status",
      header: "상태",
      headerClassName: `${headerClass} w-[88px]`,
      cellClassName: cellClass,
      render: (row) => <StatusValueBadge label={row.statusLabel} color={row.statusColor} />,
    },
    {
      key: "hospital",
      header: "병원",
      headerClassName: headerClass,
      cellClassName: `${cellClass} font-medium text-gray-800`,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate">{row.hospitalName}</p>
          {row.contextQna ? (
            <p className="mt-0.5 truncate text-theme-xs font-normal text-gray-500">{row.contextQna.question}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "requester",
      header: "요청자",
      headerClassName: `${headerClass} w-[120px]`,
      cellClassName: `${cellClass} text-gray-600`,
      render: (row) => row.requesterName,
    },
    {
      key: "assignedStaff",
      header: "담당 상담원",
      headerClassName: `${headerClass} w-[120px]`,
      cellClassName: `${cellClass} text-gray-600`,
      render: (row) => row.assignedStaffName,
    },
    {
      key: "requestedAt",
      header: "요청",
      headerClassName: `${headerClass} w-[150px]`,
      cellClassName: `${cellClass} whitespace-nowrap text-gray-500`,
      render: (row) => row.requestedAt,
    },
    {
      key: "connectedAt",
      header: "연결",
      headerClassName: `${headerClass} w-[150px]`,
      cellClassName: `${cellClass} whitespace-nowrap text-gray-500`,
      render: (row) => row.connectedAt,
    },
    {
      key: "closedAt",
      header: "종료·취소",
      headerClassName: `${headerClass} w-[150px]`,
      cellClassName: `${cellClass} whitespace-nowrap text-gray-500`,
      render: (row) => row.closedAt,
    },
    {
      key: "waiting",
      header: "대기",
      headerClassName: `${headerClass} w-[104px]`,
      cellClassName: `${cellClass} whitespace-nowrap text-gray-500`,
      render: (row) => row.waitingLabel,
    },
    {
      key: "duration",
      header: "상담 시간",
      headerClassName: `${headerClass} w-[104px]`,
      cellClassName: `${cellClass} whitespace-nowrap text-gray-500`,
      render: (row) => row.durationLabel,
    },
    {
      key: "closeReason",
      header: "종료 사유",
      headerClassName: `${headerClass} w-[120px]`,
      cellClassName: cellClass,
      render: (row) =>
        row.closeReason ? (
          <span className={row.closeReason === "대기 시간 초과" ? "font-medium text-error-600" : "text-gray-600"}>
            {row.closeReason}
          </span>
        ) : (
          <span className="text-gray-400">-</span>
        ),
    },
  ];
}

type HospitalChatbotConsultationRecordTableProps = {
  rows: HospitalChatbotConsultationRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onGoPage: (page: number) => void;
  onRowClick: (row: HospitalChatbotConsultationRow) => void;
};

export function HospitalChatbotConsultationRecordTable({
  onRowClick,
  ...props
}: HospitalChatbotConsultationRecordTableProps) {
  const columns = React.useMemo(() => buildColumns(), []);

  return (
    <DataTable
      {...props}
      tableClassName="w-full min-w-[1240px] table-fixed"
      columns={columns}
      getRowKey={(row) => row.id}
      onRowClick={onRowClick}
      emptyText="조건에 맞는 상담 기록이 없습니다."
    />
  );
}
