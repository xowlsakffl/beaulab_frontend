import { DataTable, type DataTableColumn } from "@beaulab/ui-admin";

import { StatisticsBar } from "@/components/common/StatisticsBarRow";
import { HospitalChatbotStatisticsSection } from "./HospitalChatbotStatisticsSection";
import {
  formatChatbotNumber,
  formatChatbotRatio,
  type ChatbotStatisticsQnaRow,
} from "@/lib/hospital-chatbot/statistics";

type HospitalChatbotTopQnasProps = {
  title: string;
  rows: ChatbotStatisticsQnaRow[];
  /** 정렬 기준이 되는 열. 상담 유발 표는 상담, 인기 질문 표는 클릭이 먼저 온다. */
  primary: "requested" | "viewed";
  /** 이용 이벤트가 이 기간에 없으면 클릭·전환율 대신 "수집 전"을 보인다. */
  usageCollected: boolean;
  footer?: React.ReactNode;
  loading?: boolean;
  onRowClick?: (row: ChatbotStatisticsQnaRow) => void;
};

const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
const cellClass = "px-3 py-3 text-left align-middle";

export function HospitalChatbotTopQnas({
  title,
  rows,
  primary,
  usageCollected,
  footer,
  loading = false,
  onRowClick,
}: HospitalChatbotTopQnasProps) {
  const maximum = Math.max(0, ...rows.map((row) => row[primary]));
  const collected = primary === "requested" || usageCollected;
  const requestedColumn: DataTableColumn<ChatbotStatisticsQnaRow> = {
    key: "requested",
    header: "상담",
    headerClassName: `${headerClass} w-[72px]`,
    cellClassName: `${cellClass} text-gray-800 tabular-nums`,
    render: (row) => formatChatbotNumber(row.requested),
  };
  const viewedColumn: DataTableColumn<ChatbotStatisticsQnaRow> = {
    key: "viewed",
    header: "클릭",
    headerClassName: `${headerClass} w-[72px]`,
    cellClassName: `${cellClass} text-gray-600 tabular-nums`,
    render: (row) =>
      usageCollected ? formatChatbotNumber(row.viewed) : <span className="text-gray-400">수집 전</span>,
  };
  const columns: DataTableColumn<ChatbotStatisticsQnaRow>[] = [
    {
      key: "rank",
      header: "#",
      headerClassName: `${headerClass} w-[40px]`,
      cellClassName: `${cellClass} text-gray-400 tabular-nums`,
      render: (row) => rows.indexOf(row) + 1,
    },
    {
      key: "question",
      header: "질문",
      headerClassName: headerClass,
      cellClassName: `${cellClass} font-medium text-gray-800`,
      render: (row) => (
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-1.5">
            <p className="min-w-0 truncate" title={row.question}>
              {row.question}
            </p>
            {row.deleted ? <span className="shrink-0 text-theme-xs font-normal text-gray-400">삭제됨</span> : null}
          </div>
          <StatisticsBar amount={collected ? row[primary] : 0} maximum={maximum} />
        </div>
      ),
    },
    ...(primary === "requested" ? [requestedColumn, viewedColumn] : [viewedColumn, requestedColumn]),
    {
      key: "conversion",
      header: "전환율",
      headerClassName: `${headerClass} w-[80px]`,
      cellClassName: `${cellClass} text-gray-600 tabular-nums`,
      render: (row) =>
        usageCollected ? formatChatbotRatio(row.requested, row.viewed) : <span className="text-gray-400">—</span>,
    },
  ];

  return (
    <HospitalChatbotStatisticsSection title={title} loading={loading} className="min-h-[360px]">
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.qnaId}
        loading={loading && rows.length === 0}
        loadingVariant="spinner"
        loadingLabel="질문을 불러오는 중"
        emptyText="이 기간에 해당하는 질문이 없습니다."
        hideFooterSummary
        fillHeight
        variant="embedded"
        tableClassName="w-full table-fixed"
        onRowClick={onRowClick}
        isRowClickable={(row) => Boolean(onRowClick) && !row.deleted}
        getRowClassName={(row) => (row.deleted ? "opacity-60" : "")}
      />
      {footer ? <p className="shrink-0 px-5 py-4 text-xs text-gray-500">{footer}</p> : null}
    </HospitalChatbotStatisticsSection>
  );
}
