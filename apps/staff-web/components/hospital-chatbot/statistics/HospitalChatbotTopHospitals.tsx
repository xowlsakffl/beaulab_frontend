import { DataTable, type DataTableColumn } from "@beaulab/ui-admin";

import { HospitalChatbotStatisticsSection } from "./HospitalChatbotStatisticsSection";
import {
  formatChatbotNumber,
  formatChatbotRatio,
  type ChatbotStatisticsHospitalRow,
} from "@/lib/hospital-chatbot/statistics";

type HospitalChatbotTopHospitalsProps = {
  rows: ChatbotStatisticsHospitalRow[];
  usageCollected: boolean;
  loading?: boolean;
  onRowClick?: (row: ChatbotStatisticsHospitalRow) => void;
};

const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
const cellClass = "px-3 py-3 text-left align-middle";
const numberClass = `${cellClass} tabular-nums`;

export function HospitalChatbotTopHospitals({
  rows,
  usageCollected,
  loading = false,
  onRowClick,
}: HospitalChatbotTopHospitalsProps) {
  const usage = (value: number) =>
    usageCollected ? formatChatbotNumber(value) : <span className="text-gray-400">수집 전</span>;

  const columns: DataTableColumn<ChatbotStatisticsHospitalRow>[] = [
    {
      key: "name",
      header: "병의원",
      headerClassName: headerClass,
      cellClassName: `${cellClass} font-medium text-gray-800`,
      render: (row) => (
        <p className="truncate" title={row.name}>
          {row.name}
        </p>
      ),
    },
    {
      key: "requested",
      header: "요청",
      headerClassName: `${headerClass} w-[72px]`,
      cellClassName: `${numberClass} text-gray-800`,
      render: (row) => formatChatbotNumber(row.requested),
    },
    {
      key: "connected",
      header: "연결률",
      headerClassName: `${headerClass} w-[80px]`,
      cellClassName: `${numberClass} text-gray-600`,
      render: (row) => formatChatbotRatio(row.connected, row.requested),
    },
    {
      key: "opened",
      header: "열람",
      headerClassName: `${headerClass} w-[72px]`,
      cellClassName: `${numberClass} text-gray-600`,
      render: (row) => usage(row.opened),
    },
    {
      key: "qnaViewed",
      header: "질문 클릭",
      headerClassName: `${headerClass} w-[88px]`,
      cellClassName: `${numberClass} text-gray-600`,
      render: (row) => usage(row.qnaViewed),
    },
  ];

  return (
    <HospitalChatbotStatisticsSection
      title="병의원별 요청 Top 5"
      loading={loading}
      className={rows.length === 0 ? "min-h-[360px]" : undefined}
    >
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.hospitalId}
        loading={loading && rows.length === 0}
        loadingVariant="spinner"
        loadingLabel="병의원을 불러오는 중"
        emptyText="이 기간에 상담을 요청한 병의원이 없습니다."
        hideFooterSummary
        fillHeight
        variant="embedded"
        tableClassName="w-full table-fixed"
        onRowClick={onRowClick}
      />
    </HospitalChatbotStatisticsSection>
  );
}
