"use client";

import React from "react";
import {
  Button,
  DataTable,
  DataTableSortHeader,
  FormCheckbox,
  Switch,
  type DataTableColumn,
  type DataTableMeta,
  StatusValueBadge,
  CategoryBadgeList,
} from "@beaulab/ui-admin";

import {
  formatHospitalReviewCost,
  formatHospitalReviewRating,
  type HospitalReviewRow,
  type HospitalReviewSortField,
  type HospitalReviewSortState,
} from "@/lib/hospital-review/list";
import { reportStatusBadgeColor, reportStatusBadgeLabel } from "@/lib/common/report-status";
import { HospitalReviewImagePreview } from "./HospitalReviewImagePreview";

function SortHeader({
  field,
  label,
  sortState,
  onToggleSort,
}: {
  field: HospitalReviewSortField;
  label: string;
  sortState: HospitalReviewSortState;
  onToggleSort: (field: HospitalReviewSortField) => void;
}) {
  return (
    <DataTableSortHeader
      label={label}
      active={sortState.enabled && sortState.field === field}
      direction={sortState.direction}
      onClick={() => onToggleSort(field)}
      className="inline-flex min-w-0 items-center gap-1 px-0 text-xs leading-tight whitespace-normal"
      labelClassName="min-w-0 break-keep"
      iconClassName="shrink-0 text-xs text-gray-400"
    />
  );
}

function SelectionCheckbox({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <span onClick={(event) => event.stopPropagation()}>
      <FormCheckbox
        size="sm"
        ariaLabel={label}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="size-4"
      />
    </span>
  );
}

function renderCategoryBadges(row: HospitalReviewRow) {
  return <CategoryBadgeList values={[row.categoryName]} title={row.categoryName} wrapLabels />;
}

function renderImagePreview(row: HospitalReviewRow) {
  return (
    <HospitalReviewImagePreview
      id={row.id}
      image={row.firstImage}
      imageCount={row.beforeImageCount + row.afterImageCount}
    />
  );
}

function buildHospitalReviewColumns({
  sortState,
  selectedIds,
  allPageRowsSelected,
  hasSelectableRows,
  visibilityUpdatingIds,
  visibilityControlsDisabled,
  canUpdateStatus,
  onToggleSort,
  onToggleRow,
  onToggleAllRows,
  onRowVisibilityChange,
}: {
  sortState: HospitalReviewSortState;
  selectedIds: Set<number>;
  allPageRowsSelected: boolean;
  hasSelectableRows: boolean;
  visibilityUpdatingIds: Set<number>;
  visibilityControlsDisabled: boolean;
  canUpdateStatus: boolean;
  onToggleSort: (field: HospitalReviewSortField) => void;
  onToggleRow: (row: HospitalReviewRow, checked: boolean) => void;
  onToggleAllRows: (checked: boolean) => void;
  onRowVisibilityChange: (row: HospitalReviewRow, status: "ACTIVE" | "INACTIVE") => void;
}): DataTableColumn<HospitalReviewRow>[] {
  const headerBaseClass = "px-2 py-3 text-left font-semibold text-theme-xs text-gray-600 ";
  const cellBaseClass = "px-2 py-4 text-start align-middle ";
  const nowrapCellClass = `${cellBaseClass} whitespace-nowrap`;
  const imageHeaderClass = "px-2 py-3 text-left font-semibold text-theme-xs text-gray-600 ";
  const imageCellClass = "px-2 py-4 text-start align-middle ";

  const selectionColumn: DataTableColumn<HospitalReviewRow> = {
    key: "select",
    headerClassName: `${headerBaseClass} w-[48px]`,
    cellClassName: `${nowrapCellClass} w-[48px]`,
    header: (
      <SelectionCheckbox
        label="현재 페이지 후기 전체 선택"
        checked={allPageRowsSelected}
        disabled={!hasSelectableRows || visibilityControlsDisabled}
        onChange={onToggleAllRows}
      />
    ),
    render: (row) => (
      <SelectionCheckbox
        label={`후기 ${row.id} 선택`}
        checked={selectedIds.has(row.id)}
        disabled={row.visibilityChangeLocked || visibilityControlsDisabled}
        onChange={(checked) => onToggleRow(row, checked)}
      />
    ),
  };

  return [
    ...(canUpdateStatus ? [selectionColumn] : []),
    {
      key: "id",
      headerClassName: `${headerBaseClass} w-[88px]`,
      cellClassName: `${nowrapCellClass} w-[88px]`,
      header: <SortHeader field="id" label="ID" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.id,
    },
    {
      key: "createdAt",
      headerClassName: `${headerBaseClass} w-[132px]`,
      cellClassName: `${nowrapCellClass} w-[132px]`,
      header: <SortHeader field="created_at" label="작성일" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.createdAt,
    },
    {
      key: "category",
      headerClassName: `${headerBaseClass} w-[280px]`,
      cellClassName: `${cellBaseClass} w-[280px]`,
      header: "카테고리",
      render: renderCategoryBadges,
    },
    {
      key: "images",
      headerClassName: `${imageHeaderClass} w-[81px]`,
      cellClassName: `${imageCellClass} w-[81px]`,
      header: "이미지",
      render: renderImagePreview,
    },
    {
      key: "author",
      headerClassName: `${headerBaseClass} w-[112px]`,
      cellClassName: `${cellBaseClass} w-[112px]`,
      header: "닉네임",
      render: (row) => (
        <span className="line-clamp-2 block break-words" title={row.authorName}>
          {row.authorName}
        </span>
      ),
    },
    {
      key: "hospital",
      headerClassName: `${headerBaseClass}`,
      cellClassName: `${cellBaseClass}`,
      header: "병의원명",
      render: (row) => (
        <span className="line-clamp-2 block font-medium text-gray-800" title={row.hospitalName}>
          {row.hospitalName}
        </span>
      ),
    },
    {
      key: "cost",
      headerClassName: `${headerBaseClass} w-[120px]`,
      cellClassName: `${nowrapCellClass} w-[120px]`,
      header: <SortHeader field="cost" label="시/수술비용" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => formatHospitalReviewCost(row.cost),
    },
    {
      key: "rating",
      headerClassName: `${headerBaseClass} w-[76px]`,
      cellClassName: `${nowrapCellClass} w-[76px]`,
      header: <SortHeader field="rating" label="평점" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => formatHospitalReviewRating(row.rating),
    },
    {
      key: "status",
      headerClassName: `${headerBaseClass} w-[76px]`,
      cellClassName: `${nowrapCellClass} w-[76px]`,
      header: <SortHeader field="status" label="공개여부" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => (
        <span onClick={(event) => event.stopPropagation()}>
          <Switch
            checked={row.isVisible}
            disabled={
              !canUpdateStatus ||
              row.visibilityChangeLocked ||
              visibilityControlsDisabled ||
              visibilityUpdatingIds.has(row.id)
            }
            ariaLabel={`후기 ${row.id} 노출 상태 변경`}
            onChange={(checked) => onRowVisibilityChange(row, checked ? "ACTIVE" : "INACTIVE")}
          />
        </span>
      ),
    },
    {
      key: "likeCount",
      headerClassName: `${headerBaseClass} w-[78px]`,
      cellClassName: `${nowrapCellClass} w-[78px]`,
      header: <SortHeader field="like_count" label="좋아요수" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.likeCount.toLocaleString(),
    },
    {
      key: "saveCount",
      headerClassName: `${headerBaseClass} w-[76px]`,
      cellClassName: `${nowrapCellClass} w-[76px]`,
      header: <SortHeader field="save_count" label="저장횟수" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.saveCount.toLocaleString(),
    },
    {
      key: "commentCount",
      headerClassName: `${headerBaseClass} w-[76px]`,
      cellClassName: `${nowrapCellClass} w-[76px]`,
      header: <SortHeader field="comment_count" label="댓글수" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.commentCount.toLocaleString(),
    },
    {
      key: "viewCount",
      headerClassName: `${headerBaseClass} w-[76px]`,
      cellClassName: `${nowrapCellClass} w-[76px]`,
      header: <SortHeader field="view_count" label="조회수" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.viewCount.toLocaleString(),
    },
    {
      key: "reportStatus",
      headerClassName: `${headerBaseClass} w-[82px]`,
      cellClassName: `${nowrapCellClass} w-[82px]`,
      header: "상태",
      render: (row) => (
        <StatusValueBadge
          label={row.reportStatusLabel || reportStatusBadgeLabel(row.reportStatus)}
          color={reportStatusBadgeColor(row.reportStatus)}
        />
      ),
    },
  ];
}

type HospitalReviewsDataTableProps = {
  rows: HospitalReviewRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  sortState: HospitalReviewSortState;
  selectedIds: Set<number>;
  visibilityUpdatingIds: Set<number>;
  bulkUpdating: boolean;
  canUpdateStatus: boolean;
  onToggleSort: (field: HospitalReviewSortField) => void;
  onGoPage: (page: number) => void;
  onToggleRow: (row: HospitalReviewRow, checked: boolean) => void;
  onToggleAllRows: (checked: boolean) => void;
  onBulkVisibilityChange: (status: "ACTIVE" | "INACTIVE") => void;
  onRowVisibilityChange: (row: HospitalReviewRow, status: "ACTIVE" | "INACTIVE") => void;
  onOpenDetail: (row: HospitalReviewRow) => void;
};

export function HospitalReviewsDataTable({
  rows,
  meta,
  loading,
  refreshing,
  error,
  sortState,
  selectedIds,
  visibilityUpdatingIds,
  bulkUpdating,
  canUpdateStatus,
  onToggleSort,
  onGoPage,
  onToggleRow,
  onToggleAllRows,
  onBulkVisibilityChange,
  onRowVisibilityChange,
  onOpenDetail,
}: HospitalReviewsDataTableProps) {
  const selectedCount = selectedIds.size;
  const selectableRows = React.useMemo(() => rows.filter((row) => !row.visibilityChangeLocked), [rows]);
  const allPageRowsSelected = selectableRows.length > 0 && selectableRows.every((row) => selectedIds.has(row.id));
  const columns = React.useMemo(
    () =>
      buildHospitalReviewColumns({
        sortState,
        selectedIds,
        allPageRowsSelected,
        hasSelectableRows: selectableRows.length > 0,
        visibilityUpdatingIds,
        visibilityControlsDisabled: bulkUpdating || loading || refreshing,
        canUpdateStatus,
        onToggleSort,
        onToggleRow,
        onToggleAllRows,
        onRowVisibilityChange,
      }),
    [
      allPageRowsSelected,
      bulkUpdating,
      canUpdateStatus,
      loading,
      onRowVisibilityChange,
      onToggleAllRows,
      onToggleRow,
      onToggleSort,
      refreshing,
      selectedIds,
      selectableRows.length,
      sortState,
      visibilityUpdatingIds,
    ],
  );

  return (
    <DataTable
      tableClassName="w-[max(100%,1560px)] table-fixed"
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      loadingVariant="spinner"
      loadingLabel="후기 목록 불러오는 중"
      loading={loading}
      refreshing={refreshing}
      error={error}
      meta={meta}
      onGoPage={onGoPage}

      onRowClick={onOpenDetail}

      rightActions={
        canUpdateStatus ? (
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={selectedCount === 0 || bulkUpdating || loading || refreshing}
              onClick={() => onBulkVisibilityChange("ACTIVE")}
              className="h-8 min-w-16 px-3 text-[13px]"
            >
              노출
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={selectedCount === 0 || bulkUpdating || loading || refreshing}
              onClick={() => onBulkVisibilityChange("INACTIVE")}
              className="h-8 min-w-16 px-3 text-[13px]"
            >
              미노출
            </Button>
          </div>
        ) : undefined
      }
      emptyText="조건에 맞는 후기가 없습니다."
    />
  );
}
