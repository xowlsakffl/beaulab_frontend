"use client";

import { DataTable, type DataTableColumn } from "@beaulab/ui-admin";

import {
  formatReportedContentDetailDateTime,
  formatReportedContentReason,
  formatReportedContentReporterName,
  type ReportedContentDetailReportItem,
  type ReportedContentReportsMeta,
} from "@/lib/reported-content/detail";

type ReportedContentReportsListProps = {
  reports: ReportedContentDetailReportItem[];
  meta: ReportedContentReportsMeta | null;
  loading: boolean;
  error: string | null;
  page: number;
  loadingLabel?: string;
  emptyLabel?: string;
  disabled?: boolean;
  onPageChange: (page: number) => void;
};

const columns: DataTableColumn<ReportedContentDetailReportItem>[] = [
  {
    key: "reporter",
    header: "신고자",
    headerClassName: "w-[26%] px-3 text-left whitespace-nowrap",
    cellClassName: "px-3 text-left text-xs leading-5 text-gray-600",
    render: (report) => (
      <span className="block truncate" title={formatReportedContentReporterName(report)}>
        {formatReportedContentReporterName(report)}
      </span>
    ),
  },
  {
    key: "reason",
    header: "신고사유",
    headerClassName: "px-3 text-left",
    cellClassName: "px-3 text-left text-xs leading-5 break-words text-gray-600",
    render: formatReportedContentReason,
  },
  {
    key: "reportedAt",
    header: "신고일",
    headerClassName: "w-44 px-3 text-left whitespace-nowrap",
    cellClassName: "px-3 text-left text-xs leading-5 whitespace-nowrap text-gray-600",
    render: (report) => formatReportedContentDetailDateTime(report.created_at),
  },
];

export function reportedContentReportsTotal(
  meta: ReportedContentReportsMeta | null,
  reports: ReportedContentDetailReportItem[],
  totalFallback?: number,
) {
  return Number(meta?.total ?? totalFallback ?? reports.length);
}

export function ReportedContentReportsList({
  reports,
  meta,
  loading,
  error,
  page,
  loadingLabel = "신고목록을 불러오는 중",
  emptyLabel = "신고목록이 없습니다.",
  disabled = false,
  onPageChange,
}: ReportedContentReportsListProps) {
  const currentPage = Number(meta?.current_page ?? page);
  const lastPage = Math.max(1, Number(meta?.last_page ?? 1));

  return (
    <div className="min-w-0 border-t border-gray-200">
      <DataTable
        variant="embedded"
        hideFooterSummary
        tableClassName="w-full table-fixed [&_td]:text-xs [&_td_p]:text-xs"
        columns={columns}
        rows={reports}
        getRowKey={(report) => report.id ?? `${currentPage}-${reports.indexOf(report)}`}
        loading={loading}
        loadingVariant="spinner"
        loadingLabel={loadingLabel}
        error={error}
        emptyText={emptyLabel}
        refreshing={disabled}
        meta={
          meta
            ? {
                total: Number(meta.total ?? reports.length),
                current_page: currentPage,
                last_page: lastPage,
                per_page: Number(meta.per_page ?? reports.length),
              }
            : null
        }
        onGoPage={loading || disabled ? undefined : onPageChange}
      />
    </div>
  );
}
