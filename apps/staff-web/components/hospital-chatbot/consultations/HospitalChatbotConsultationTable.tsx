import React from "react";
import { Button, DataTable, StatusValueBadge, type DataTableColumn, type DataTableMeta } from "@beaulab/ui-admin";

import { canClaim, canEnd, type HospitalChatbotConsultationRow } from "@/lib/hospital-chatbot/consultations";

type ActionOptions = {
  currentStaffId: number | null;
  pendingId: number | null;
  onClaim: (row: HospitalChatbotConsultationRow) => void;
  onEnd: (row: HospitalChatbotConsultationRow) => void;
};

function renderActions(
  row: HospitalChatbotConsultationRow,
  { currentStaffId, pendingId, onClaim, onEnd }: ActionOptions,
) {
  if (canClaim(row)) {
    return (
      <Button type="button" variant="brand" size="sm" disabled={pendingId !== null} onClick={() => onClaim(row)}>
        {pendingId === row.id ? "연결 중..." : "상담 연결"}
      </Button>
    );
  }

  if (canEnd(row, currentStaffId)) {
    return (
      <Button type="button" variant="outline" size="sm" disabled={pendingId !== null} onClick={() => onEnd(row)}>
        {pendingId === row.id ? "종료 중..." : "상담 종료"}
      </Button>
    );
  }

  if (row.status === "CONNECTED") {
    return <span className="text-theme-xs text-gray-400">담당 상담원만 종료할 수 있습니다</span>;
  }

  return <span className="text-theme-xs text-gray-400">-</span>;
}

function buildColumns(options: ActionOptions): DataTableColumn<HospitalChatbotConsultationRow>[] {
  const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
  const cellClass = "px-3 py-4 text-start align-middle";

  return [
    {
      key: "status",
      header: "상태",
      headerClassName: `${headerClass} w-[96px]`,
      cellClassName: cellClass,
      render: (row) => <StatusValueBadge label={row.statusLabel} color={row.statusColor} />,
    },
    {
      key: "hospital",
      header: "병원",
      headerClassName: headerClass,
      cellClassName: `${cellClass} font-medium text-gray-800`,
      // 무엇을 보다 불렀는지가 어느 상담부터 잡을지를 가른다. 열을 늘리는 대신 병원 아래에 한 줄로 붙인다.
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
      headerClassName: `${headerClass} w-[140px]`,
      cellClassName: `${cellClass} text-gray-600`,
      render: (row) => row.requesterName,
    },
    {
      key: "requestedAt",
      header: "요청 시각",
      headerClassName: `${headerClass} w-[160px]`,
      cellClassName: `${cellClass} whitespace-nowrap text-gray-500`,
      render: (row) => row.requestedAt,
    },
    {
      key: "waiting",
      header: "대기 시간",
      headerClassName: `${headerClass} w-[120px]`,
      cellClassName: `${cellClass} whitespace-nowrap`,
      render: (row) => (
        <span className={row.status === "WAITING" ? "font-semibold text-amber-700" : "text-gray-500"}>
          {row.waitingLabel}
        </span>
      ),
    },
    {
      key: "assignedStaff",
      header: "담당 상담원",
      headerClassName: `${headerClass} w-[140px]`,
      cellClassName: `${cellClass} text-gray-600`,
      render: (row) => row.assignedStaffName,
    },
    {
      key: "closeReason",
      header: "종료 사유",
      headerClassName: `${headerClass} w-[130px]`,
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
    {
      key: "actions",
      header: "동작",
      headerClassName: `${headerClass} w-[150px]`,
      cellClassName: `${cellClass} text-right`,
      // 버튼을 눌렀을 때 행 클릭까지 함께 타지 않도록 이벤트를 여기서 끊는다.
      render: (row) => (
        <span role="presentation" onClick={(event) => event.stopPropagation()}>
          {renderActions(row, options)}
        </span>
      ),
    },
  ];
}

type HospitalChatbotConsultationTableProps = {
  rows: HospitalChatbotConsultationRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  currentStaffId: number | null;
  pendingId: number | null;
  onGoPage: (page: number) => void;
  onClaim: (row: HospitalChatbotConsultationRow) => void;
  onEnd: (row: HospitalChatbotConsultationRow) => void;
  onRowClick: (row: HospitalChatbotConsultationRow) => void;
};

export function HospitalChatbotConsultationTable({
  currentStaffId,
  pendingId,
  onClaim,
  onEnd,
  onRowClick,
  ...props
}: HospitalChatbotConsultationTableProps) {
  const columns = React.useMemo(
    () => buildColumns({ currentStaffId, pendingId, onClaim, onEnd }),
    [currentStaffId, onClaim, onEnd, pendingId],
  );

  return (
    <DataTable
      {...props}
      tableClassName="w-full min-w-[1090px] table-fixed"
      columns={columns}
      getRowKey={(row) => row.id}
      onRowClick={onRowClick}
      getRowClassName={(row) => (row.status === "WAITING" ? "cursor-pointer bg-amber-50/50" : "cursor-pointer")}
      loadingVariant="spinner"
      loadingLabel="상담 목록 불러오는 중"
      emptyText="조건에 맞는 상담이 없습니다."
    />
  );
}
