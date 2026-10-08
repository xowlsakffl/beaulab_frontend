import { DataTable, type DataTableColumn } from "@beaulab/ui-admin";

import { DashboardCard } from "@/components/common/DashboardCard";
import {
  formatChatbotNumber,
  formatChatbotRatio,
  type ChatbotDashboardHospitalRow,
} from "@/lib/hospital-chatbot/dashboard";

type HospitalChatbotTopHospitalsProps = {
  rows: ChatbotDashboardHospitalRow[];
  usageCollected: boolean;
  loading?: boolean;
  onRowClick: (row: ChatbotDashboardHospitalRow) => void;
};

const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
const cellClass = "px-3 py-3 text-start align-middle";
const numberClass = `${cellClass} text-right tabular-nums`;

export function HospitalChatbotTopHospitals({
  rows,
  usageCollected,
  loading = false,
  onRowClick,
}: HospitalChatbotTopHospitalsProps) {
  const usage = (value: number) =>
    usageCollected ? formatChatbotNumber(value) : <span className="text-gray-400">수집 전</span>;

  const columns: DataTableColumn<ChatbotDashboardHospitalRow>[] = [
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
      headerClassName: `${headerClass} w-[72px] text-right`,
      cellClassName: `${numberClass} text-gray-800`,
      render: (row) => formatChatbotNumber(row.requested),
    },
    {
      key: "connected",
      header: "연결률",
      headerClassName: `${headerClass} w-[80px] text-right`,
      cellClassName: `${numberClass} text-gray-600`,
      render: (row) => formatChatbotRatio(row.connected, row.requested),
    },
    {
      key: "opened",
      header: "열람",
      headerClassName: `${headerClass} w-[72px] text-right`,
      cellClassName: `${numberClass} text-gray-600`,
      render: (row) => usage(row.opened),
    },
    {
      key: "qnaViewed",
      header: "질문 클릭",
      headerClassName: `${headerClass} w-[88px] text-right`,
      cellClassName: `${numberClass} text-gray-600`,
      render: (row) => usage(row.qnaViewed),
    },
  ];

  return (
    <DashboardCard
      title="병의원별 요청 Top 5"
      description="자주 부르는 병의원. 연결률이 낮으면 그 병의원 요청이 몰리는 시간대를 봅니다. 행을 누르면 상담 관리에서 그 병의원만 봅니다."
      loading={loading}
    >
      <div className="mt-4">
        <DataTable
          columns={columns}
          rows={rows}
          getRowKey={(row) => row.hospitalId}
          loading={loading && rows.length === 0}
          loadingVariant="spinner"
          loadingLabel="병의원을 불러오는 중"
          emptyText="이 기간에 상담을 요청한 병의원이 없습니다."
          hideFooterSummary
          onRowClick={onRowClick}
          getRowClassName={() => "cursor-pointer"}
        />
      </div>
    </DashboardCard>
  );
}
