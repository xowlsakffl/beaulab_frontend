import { DataTable, type DataTableColumn } from "@beaulab/ui-admin";

import { DashboardCard } from "@/components/common/DashboardCard";
import { formatChatbotNumber, formatChatbotRatio, type ChatbotDashboardQnaRow } from "@/lib/hospital-chatbot/dashboard";

type HospitalChatbotTopQnasProps = {
  title: string;
  description: string;
  rows: ChatbotDashboardQnaRow[];
  /** 정렬 기준이 되는 열. 상담 유발 표는 상담, 인기 질문 표는 클릭이 먼저 온다. */
  primary: "requested" | "viewed";
  /** 이용 이벤트가 이 기간에 없으면 클릭·전환율 대신 "수집 전"을 보인다. */
  usageCollected: boolean;
  footer?: React.ReactNode;
  loading?: boolean;
  onRowClick?: (row: ChatbotDashboardQnaRow) => void;
};

const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
const cellClass = "px-3 py-3 text-start align-middle";

export function HospitalChatbotTopQnas({
  title,
  description,
  rows,
  primary,
  usageCollected,
  footer,
  loading = false,
  onRowClick,
}: HospitalChatbotTopQnasProps) {
  const max = Math.max(0, ...rows.map((row) => row[primary]));

  const requestedColumn: DataTableColumn<ChatbotDashboardQnaRow> = {
    key: "requested",
    header: "상담",
    headerClassName: `${headerClass} w-[72px] text-right`,
    cellClassName: `${cellClass} text-right tabular-nums text-gray-800`,
    render: (row) => formatChatbotNumber(row.requested),
  };
  const viewedColumn: DataTableColumn<ChatbotDashboardQnaRow> = {
    key: "viewed",
    header: "클릭",
    headerClassName: `${headerClass} w-[72px] text-right`,
    cellClassName: `${cellClass} text-right tabular-nums text-gray-600`,
    render: (row) =>
      usageCollected ? formatChatbotNumber(row.viewed) : <span className="text-gray-400">수집 전</span>,
  };

  const columns: DataTableColumn<ChatbotDashboardQnaRow>[] = [
    {
      key: "rank",
      header: "#",
      headerClassName: `${headerClass} w-[40px]`,
      cellClassName: `${cellClass} text-gray-400`,
      render: (row) => rows.indexOf(row) + 1,
    },
    {
      key: "question",
      header: "질문",
      headerClassName: headerClass,
      cellClassName: `${cellClass} font-medium text-gray-800`,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate" title={row.question}>
            {row.question}
            {row.deleted ? <span className="ml-1.5 text-theme-xs font-normal text-gray-400">삭제됨</span> : null}
          </p>
          {/* 막대는 1위 대비 비율. 숫자는 옆 열에 있으니 여기선 길이만 말한다. */}
          <div className="mt-1 h-1.5 w-full max-w-[220px] rounded-full bg-gray-100">
            <div
              className="h-1.5 rounded-full bg-brand-400"
              style={{ width: max > 0 ? `${Math.round((row[primary] / max) * 100)}%` : 0 }}
            />
          </div>
        </div>
      ),
    },
    ...(primary === "requested" ? [requestedColumn, viewedColumn] : [viewedColumn, requestedColumn]),
    {
      key: "conversion",
      header: "전환율",
      headerClassName: `${headerClass} w-[80px] text-right`,
      cellClassName: `${cellClass} text-right tabular-nums text-gray-600`,
      // 클릭 대비 상담. 높으면 답변이 부족한 질문이고, 낮으면 잘 된 답변이다.
      render: (row) =>
        usageCollected ? formatChatbotRatio(row.requested, row.viewed) : <span className="text-gray-400">—</span>,
    },
  ];

  return (
    <DashboardCard title={title} description={description} loading={loading}>
      <div className="mt-4">
        <DataTable
          columns={columns}
          rows={rows}
          getRowKey={(row) => row.qnaId}
          loading={loading && rows.length === 0}
          loadingVariant="spinner"
          loadingLabel="질문을 불러오는 중"
          emptyText="이 기간에 해당하는 질문이 없습니다."
          hideFooterSummary
          onRowClick={onRowClick}
          isRowClickable={(row) => Boolean(onRowClick) && !row.deleted}
          getRowClassName={(row) => (row.deleted ? "opacity-60" : onRowClick ? "cursor-pointer" : "")}
        />
        {footer ? <p className="mt-3 text-xs text-gray-500">{footer}</p> : null}
      </div>
    </DashboardCard>
  );
}
