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
} from "@beaulab/ui-admin";

import { type SortField, type SortState, type TalkRow } from "@/lib/talk/list";
import { reportStatusBadgeColor, reportStatusBadgeLabel } from "@/lib/common/report-status";

function SortHeader({
  field,
  label,
  sortState,
  onToggleSort,
}: {
  field: SortField;
  label: string;
  sortState: SortState;
  onToggleSort: (field: SortField) => void;
}) {
  return (
    <DataTableSortHeader
      label={label}
      active={sortState.enabled && sortState.field === field}
      direction={sortState.direction}
      onClick={() => onToggleSort(field)}
      className={"inline-flex min-w-0 items-center gap-1 px-0 text-xs leading-tight whitespace-normal"}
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

function buildTalkColumns({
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
  sortState: SortState;
  selectedIds: Set<number>;
  allPageRowsSelected: boolean;
  hasSelectableRows: boolean;
  visibilityUpdatingIds: Set<number>;
  visibilityControlsDisabled: boolean;
  canUpdateStatus: boolean;
  onToggleSort: (field: SortField) => void;
  onToggleRow: (id: number, checked: boolean) => void;
  onToggleAllRows: (checked: boolean) => void;
  onRowVisibilityChange: (id: number, status: string) => void;
}): DataTableColumn<TalkRow>[] {
  const headerBaseClass = "px-2 py-3 text-left font-semibold text-gray-600 text-theme-xs ";
  const cellBaseClass = "px-2 py-4 text-start align-middle ";
  const nowrapCellClass = `${cellBaseClass} whitespace-nowrap`;
  const twoLineClampStyle: React.CSSProperties = {
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  };

  const selectionColumn: DataTableColumn<TalkRow> = {
    key: "select",
    headerClassName: `${headerBaseClass} w-[48px]`,
    cellClassName: `${nowrapCellClass} w-[48px]`,
    header: (
      <SelectionCheckbox
        label="현재 페이지 토크 전체 선택"
        checked={hasSelectableRows && allPageRowsSelected}
        disabled={!hasSelectableRows || visibilityControlsDisabled}
        onChange={onToggleAllRows}
      />
    ),
    render: (row) => (
      <SelectionCheckbox
        label={`토크 ${row.id} 선택`}
        checked={selectedIds.has(row.id)}
        disabled={visibilityControlsDisabled || row.visibilityChangeLocked}
        onChange={(checked) => onToggleRow(row.id, checked)}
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
      headerClassName: `${headerBaseClass} min-w-[170px] lg:min-w-0 w-[130px]`,
      cellClassName: `${cellBaseClass} min-w-[170px] lg:min-w-0 w-[130px]`,
      header: "토크유형",
      render: (row) => (
        <div className="text-sm leading-6 break-words whitespace-normal text-gray-700">{row.categoryName || "-"}</div>
      ),
    },
    {
      key: "nickname",
      headerClassName: `${headerBaseClass} w-[110px]`,
      cellClassName: `${cellBaseClass} w-[110px]`,
      header: "닉네임",
      render: (row) => (
        <span className="block text-sm break-words whitespace-normal text-gray-700">{row.nickname}</span>
      ),
    },
    {
      key: "title",
      headerClassName: `${headerBaseClass} w-[180px]`,
      cellClassName: `${cellBaseClass} w-[180px]`,
      header: <SortHeader field="title" label="제목" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => (
        <span className="block font-medium break-words whitespace-normal text-gray-800" style={twoLineClampStyle}>
          {row.title}
        </span>
      ),
    },
    {
      key: "content",
      headerClassName: `${headerBaseClass}`,
      cellClassName: `${cellBaseClass}`,
      header: "내용",
      render: (row) => (
        <div className="text-sm leading-6 break-words whitespace-normal text-gray-600" style={twoLineClampStyle}>
          {row.contentPreview || "-"}
        </div>
      ),
    },
    {
      key: "isVisible",
      headerClassName: `${headerBaseClass} w-[82px]`,
      cellClassName: `${nowrapCellClass} w-[82px]`,
      header: <SortHeader field="status" label="공개여부" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => (
        <span onClick={(event) => event.stopPropagation()}>
          <Switch
            ariaLabel={`토크 ${row.id} ${row.isVisible ? "미노출로 변경" : "노출로 변경"}`}
            checked={row.isVisible}
            disabled={
              !canUpdateStatus ||
              visibilityControlsDisabled ||
              row.visibilityChangeLocked ||
              visibilityUpdatingIds.has(row.id)
            }
            onChange={(checked) => onRowVisibilityChange(row.id, checked ? "ACTIVE" : "INACTIVE")}
          />
        </span>
      ),
    },
    {
      key: "likeCount",
      headerClassName: `${headerBaseClass} w-[76px]`,
      cellClassName: `${nowrapCellClass} w-[76px]`,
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
      headerClassName: `${headerBaseClass} w-[86px]`,
      cellClassName: `${nowrapCellClass} w-[86px]`,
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

type TalksDataTableProps = {
  rows: TalkRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  sortState: SortState;
  selectedIds: Set<number>;
  visibilityUpdatingIds: Set<number>;
  bulkUpdating: boolean;
  excelDownloading: boolean;
  canUpdateStatus: boolean;
  onToggleSort: (field: SortField) => void;
  onToggleRow: (id: number, checked: boolean) => void;
  onToggleAllRows: (checked: boolean) => void;
  onBulkVisibilityChange: (status: string) => void;
  onRowVisibilityChange: (id: number, status: string) => void;
  onOpenDetail: (row: TalkRow) => void;
  onDownloadExcel: () => void;
  onGoPage: (page: number) => void;
};

export function TalksDataTable({
  rows,
  meta,
  loading,
  refreshing,
  error,
  sortState,
  selectedIds,
  visibilityUpdatingIds,
  bulkUpdating,
  excelDownloading,
  canUpdateStatus,
  onToggleSort,
  onToggleRow,
  onToggleAllRows,
  onBulkVisibilityChange,
  onRowVisibilityChange,
  onOpenDetail,
  onDownloadExcel,
  onGoPage,
}: TalksDataTableProps) {
  const selectedCount = selectedIds.size;
  const selectableRows = React.useMemo(() => rows.filter((row) => !row.visibilityChangeLocked), [rows]);
  const allPageRowsSelected = selectableRows.length > 0 && selectableRows.every((row) => selectedIds.has(row.id));
  const columns = React.useMemo(
    () =>
      buildTalkColumns({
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
      canUpdateStatus,
      onRowVisibilityChange,
      onToggleAllRows,
      onToggleRow,
      onToggleSort,
      selectedIds,
      selectableRows.length,
      sortState,
      visibilityUpdatingIds,
      bulkUpdating,
      loading,
      refreshing,
    ],
  );

  return (
    <DataTable
      tableClassName="w-full min-w-[1560px] table-fixed"
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      loadingVariant="spinner"
      loadingLabel="토크 목록 불러오는 중"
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
      footerRight={
        <Button
          type="button"
          variant="brand"
          size="sm"
          disabled={excelDownloading || loading || refreshing}
          onClick={onDownloadExcel}
          className="h-9 shrink-0 px-5"
        >
          {excelDownloading ? "다운로드 중..." : "엑셀 다운로드"}
        </Button>
      }
      emptyText="조건에 맞는 토크가 없습니다."
    />
  );
}
