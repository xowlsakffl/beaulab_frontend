import React from "react";

import {
  Building2,
  formatTelephone,
  Moon,
  DataTable,
  DataTableSortHeader,
  type DataTableColumn,
  type DataTableMeta,
  StatusValueBadge,
} from "@beaulab/ui-admin";

import {
  hospitalStatusBadgeColor,
  labelApprovalStatus,
  labelReviewStatus,
  type HospitalRow,
  type SortField,
  type SortState,
} from "@/lib/hospital/list";
import { reviewAllowStatusColor } from "@/lib/common/review-status";
import { useUnreadNotificationRows } from "@/hooks/notification/useUnreadNotificationRows";

function buildHospitalColumns({
  sortState,
  onToggleSort,
}: {
  sortState: SortState;
  onToggleSort: (field: SortField) => void;
}): DataTableColumn<HospitalRow>[] {
  const headerBaseClass =
    "border-r border-gray-200 bg-white px-3 py-2 text-left align-middle font-semibold text-theme-xs text-gray-600 last:border-r-0";
  const cellBaseClass = "border-r border-gray-100 px-3 py-3 text-start align-middle text-gray-700 last:border-r-0";
  const nowrapCellClass = `${cellBaseClass} overflow-hidden text-ellipsis whitespace-nowrap`;
  const spacedHeaderClass = headerBaseClass;
  const spacedNowrapCellClass = nowrapCellClass;
  const sortableHeader = (
    label: string,
    field: SortField,
  ): Pick<DataTableColumn<HospitalRow>, "header" | "ariaSort"> => {
    const active = sortState.enabled && sortState.field === field;
    return {
      ariaSort: active ? (sortState.direction === "asc" ? "ascending" : "descending") : "none",
      header: (
        <DataTableSortHeader
          label={label}
          active={active}
          direction={sortState.direction}
          onClick={() => onToggleSort(field)}
          indicator="triangles"
          className="inline-flex items-center gap-1 px-0 text-xs hover:bg-transparent hover:text-inherit"
        />
      ),
    };
  };

  return [
    {
      key: "id",
      headerClassName: `${headerBaseClass} w-[88px] pl-6`,
      cellClassName: `${nowrapCellClass} pl-6 tabular-nums`,
      ...sortableHeader("UID", "id"),
      render: (row) => row.id,
    },
    {
      key: "department",
      headerClassName: `${spacedHeaderClass} w-[88px]`,
      cellClassName: spacedNowrapCellClass,
      header: "분과",
      render: (row) => row.departmentLabel,
    },
    {
      key: "name",
      headerClassName: headerBaseClass,
      cellClassName: cellBaseClass,
      ...sortableHeader("병의원", "name"),
      render: (row) => (
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-white text-gray-400">
            {row.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- runtime storage URL
              <img
                src={row.logoUrl}
                alt={`${row.name} 로고`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain"
              />
            ) : (
              <Building2 aria-hidden="true" className="size-5" />
            )}
          </div>
          <span className="line-clamp-2 min-w-0 flex-1 font-medium break-words text-gray-800" title={row.name}>
            {row.name}
          </span>
        </div>
      ),
    },
    {
      key: "loginId",
      headerClassName: `${spacedHeaderClass} w-[156px]`,
      cellClassName: cellBaseClass,
      header: "아이디",
      render: (row) => (
        <div className="flex min-w-0 flex-col gap-1">
          <span
            className={`truncate ${row.hasAccount ? "text-gray-700" : "text-xs text-error-600"}`}
            title={row.hasAccount ? row.loginId : undefined}
          >
            {row.hasAccount ? row.loginId : "계정 미생성"}
          </span>
          {row.isDormant ? (
            <span className="inline-flex items-center gap-1 text-xs text-gray-500">
              <Moon aria-hidden="true" className="size-3" />
              휴면 계정
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "tel",
      headerClassName: `${spacedHeaderClass} w-[144px]`,
      cellClassName: spacedNowrapCellClass,
      header: "연락처",
      render: (row) => formatTelephone(row.tel) || "-",
    },
    {
      key: "eventCount",
      headerClassName: `${spacedHeaderClass} w-20`,
      cellClassName: `${spacedNowrapCellClass} tabular-nums`,
      ...sortableHeader("이벤트", "event_count"),
      render: (row) => row.eventCount.toLocaleString(),
    },
    {
      key: "consultationCount",
      headerClassName: `${spacedHeaderClass} w-[96px]`,
      cellClassName: `${spacedNowrapCellClass} tabular-nums`,
      ...sortableHeader("상담신청", "consultation_count"),
      render: (row) => row.consultationCount.toLocaleString(),
    },
    {
      key: "evaluation",
      headerClassName: `${spacedHeaderClass} w-[108px]`,
      cellClassName: `${spacedNowrapCellClass} tabular-nums`,
      ...sortableHeader("병의원평가", "evaluation_count"),
      render: (row) => `${row.evaluationCount.toLocaleString()}(${row.evaluationAverageRating.toFixed(1)})`,
    },
    {
      key: "reviews",
      headerClassName: `${spacedHeaderClass} w-[110px]`,
      cellClassName: `${spacedNowrapCellClass} tabular-nums`,
      header: "성형/시술후기",
      render: (row) => `${row.surgeryReviewCount.toLocaleString()}/${row.treatmentReviewCount.toLocaleString()}`,
    },
    {
      key: "viewCount",
      headerClassName: `${spacedHeaderClass} w-[84px]`,
      cellClassName: `${spacedNowrapCellClass} tabular-nums`,
      ...sortableHeader("조회수", "view_count"),
      render: (row) => row.viewCount.toLocaleString(),
    },
    {
      key: "hospitalStatus",
      headerClassName: `${spacedHeaderClass} w-[108px]`,
      cellClassName: spacedNowrapCellClass,
      ...sortableHeader("병의원상태", "status"),
      render: (row) => (
        <StatusValueBadge
          label={labelApprovalStatus(row.hospitalStatus)}
          color={hospitalStatusBadgeColor(row.hospitalStatus)}
        />
      ),
    },
    {
      key: "reviewStatus",
      headerClassName: `${spacedHeaderClass} w-[100px]`,
      cellClassName: spacedNowrapCellClass,
      ...sortableHeader("검수상태", "allow_status"),
      render: (row) => (
        <StatusValueBadge
          label={labelReviewStatus(row.reviewStatus)}
          color={reviewAllowStatusColor(row.reviewStatus)}
        />
      ),
    },
    {
      key: "lastLoginAt",
      headerClassName: `${spacedHeaderClass} w-[152px]`,
      cellClassName: spacedNowrapCellClass,
      ...sortableHeader("최근접속일", "last_login_at"),
      render: (row) => row.lastLoginAt,
    },
  ];
}

type HospitalsDataTableProps = {
  rows: HospitalRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  highlightedRowId: number | null;
  sortState: SortState;
  onToggleSort: (field: SortField) => void;
  onGoPage: (page: number) => void;
  onRowClick: (row: HospitalRow) => void;
};

export function HospitalsDataTable({
  rows,
  meta,
  loading,
  refreshing,
  error,
  highlightedRowId,
  sortState,
  onToggleSort,
  onGoPage,
  onRowClick,
}: HospitalsDataTableProps) {
  const unreadRowClass = useUnreadNotificationRows(rows, "hospital");
  const columns = React.useMemo(() => buildHospitalColumns({ sortState, onToggleSort }), [sortState, onToggleSort]);
  const getRowClassName = React.useCallback(
    (row: HospitalRow) => {
      if (row.id === highlightedRowId) return "bg-emerald-50/90 transition-colors duration-500";
      return unreadRowClass(row);
    },
    [highlightedRowId, unreadRowClass],
  );

  return (
    <DataTable
      variant="embedded"
      stickyHeader
      tableClassName="w-[1520px] min-w-full table-fixed"
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      loadingVariant="spinner"
      loadingLabel="병의원 목록 불러오는 중"
      getRowClassName={getRowClassName}
      loading={loading}
      refreshing={refreshing}
      error={error}
      meta={meta}

      onGoPage={onGoPage}
      onRowClick={onRowClick}
      emptyText="조건에 맞는 병의원이 없습니다."
    />
  );
}
