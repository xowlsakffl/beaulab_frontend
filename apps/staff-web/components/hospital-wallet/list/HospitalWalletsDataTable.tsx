"use client";

import React from "react";

import { Can } from "@/components/common/guard";
import {
  Button,
  ArrowDown,
  ArrowUp,
  DataTable,
  DataTableSortHeader,
  FormCheckbox,
  type DataTableColumn,
  type DataTableMeta,
  StatusValueBadge,
} from "@beaulab/ui-admin";

import {
  formatPoint,
  type HospitalWalletBalanceChange,
  type HospitalWalletRow,
  type HospitalWalletServicePointMode,
  type SortField,
  type SortState,
} from "@/lib/hospital-wallet/list";
import { HOSPITAL_WALLET_PERMISSIONS } from "@/lib/hospital-wallet/permissions";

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
      <FormCheckbox ariaLabel={label} checked={checked} disabled={disabled} onChange={onChange} className="size-4" />
    </span>
  );
}

function buildColumns({
  sortState,
  selectedHospitalIds,
  allPageRowsSelected,
  controlsDisabled,
  recentChanges,
  onToggleSort,
  onToggleRow,
  onToggleAllRows,
}: {
  sortState: SortState;
  selectedHospitalIds: Set<number>;
  allPageRowsSelected: boolean;
  controlsDisabled: boolean;
  recentChanges: ReadonlyMap<number, HospitalWalletBalanceChange>;
  onToggleSort: (field: SortField) => void;
  onToggleRow: (hospitalId: number, checked: boolean) => void;
  onToggleAllRows: (checked: boolean) => void;
}): DataTableColumn<HospitalWalletRow>[] {
  const headerClass = "px-2 py-3 text-left font-semibold text-theme-xs text-gray-600";
  const cellClass = "px-2 py-4 text-start align-top";
  const nowrapCellClass = cellClass + " overflow-hidden text-ellipsis whitespace-nowrap";
  const ariaSort = (field: SortField): React.AriaAttributes["aria-sort"] =>
    sortState.enabled && sortState.field === field
      ? sortState.direction === "asc"
        ? "ascending"
        : "descending"
      : "none";

  return [
    {
      key: "select",
      headerClassName: headerClass + " w-12",
      cellClassName: nowrapCellClass + " w-12",
      header: (
        <SelectionCheckbox
          label="현재 페이지 병의원 전체 선택"
          checked={allPageRowsSelected}
          disabled={controlsDisabled}
          onChange={onToggleAllRows}
        />
      ),
      render: (row) => (
        <SelectionCheckbox
          label={row.hospitalName + " 선택"}
          checked={selectedHospitalIds.has(row.hospitalId)}
          disabled={controlsDisabled || row.hospitalId <= 0 || row.hospitalDeleted}
          onChange={(checked) => onToggleRow(row.hospitalId, checked)}
        />
      ),
    },
    {
      key: "hospitalId",
      ariaSort: ariaSort("hospital_id"),
      headerClassName: headerClass + " w-24",
      cellClassName: nowrapCellClass + " w-24",
      header: <SortHeader field="hospital_id" label="HID" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.hospitalId,
    },
    {
      key: "hospitalName",
      ariaSort: ariaSort("hospital_name"),
      headerClassName: headerClass + " min-w-56",
      cellClassName: cellClass + " min-w-56",
      header: <SortHeader field="hospital_name" label="병의원" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => (
        <div className="flex items-start gap-2">
          <span className="line-clamp-2 block font-medium break-words text-gray-800" title={row.hospitalName}>
            {row.hospitalName}
          </span>
          {row.hospitalDeleted ? <StatusValueBadge label="삭제됨" color="gray" className="shrink-0" /> : null}
        </div>
      ),
    },
    {
      key: "totalBalance",
      ariaSort: ariaSort("total_balance"),
      headerClassName: headerClass + " w-40",
      cellClassName: nowrapCellClass + " w-40 font-semibold text-gray-900 tabular-nums",
      header: (
        <SortHeader field="total_balance" label="전체 잔여 포인트" sortState={sortState} onToggleSort={onToggleSort} />
      ),
      render: (row) => formatPoint(row.totalBalance),
    },
    {
      key: "paidBalance",
      ariaSort: ariaSort("paid_balance"),
      headerClassName: headerClass + " w-40",
      cellClassName: nowrapCellClass + " w-40 tabular-nums",
      header: (
        <SortHeader field="paid_balance" label="충전 잔여 포인트" sortState={sortState} onToggleSort={onToggleSort} />
      ),
      render: (row) => {
        const change = recentChanges.get(row.hospitalId);
        return (
          <div className="flex items-center gap-2">
            <span>{formatPoint(row.paidBalance)}</span>
            {change?.mode === "refund" ? (
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-error-500">
                <ArrowDown className="size-3.5" />-{formatPoint(change.amount)}
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "serviceBalance",
      ariaSort: ariaSort("service_balance"),
      headerClassName: headerClass + " w-40",
      cellClassName: nowrapCellClass + " w-40 tabular-nums",
      header: (
        <SortHeader
          field="service_balance"
          label="서비스 잔여 포인트"
          sortState={sortState}
          onToggleSort={onToggleSort}
        />
      ),
      render: (row) => {
        const change = recentChanges.get(row.hospitalId);

        return (
          <div className="flex items-center gap-2">
            <span>{formatPoint(row.serviceBalance)}</span>
            {change && change.mode !== "refund" ? (
              <span
                className={
                  "inline-flex items-center gap-0.5 text-xs font-semibold " +
                  (change.mode === "grant" ? "text-success-600" : "text-error-500")
                }
              >
                {change.mode === "grant" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />}
                {change.mode === "grant" ? "+" : "-"}
                {formatPoint(change.amount)}
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "activeEventCount",
      ariaSort: ariaSort("active_event_count"),
      headerClassName: headerClass + " w-32",
      cellClassName: nowrapCellClass + " w-32 tabular-nums",
      header: (
        <SortHeader field="active_event_count" label="진행 이벤트" sortState={sortState} onToggleSort={onToggleSort} />
      ),
      render: (row) => row.activeEventCount.toLocaleString("ko-KR"),
    },
    {
      key: "activeAdCount",
      ariaSort: ariaSort("active_ad_count"),
      headerClassName: headerClass + " w-32",
      cellClassName: nowrapCellClass + " w-32 tabular-nums",
      header: (
        <SortHeader field="active_ad_count" label="진행 광고" sortState={sortState} onToggleSort={onToggleSort} />
      ),
      render: (row) => row.activeAdCount.toLocaleString("ko-KR"),
    },
  ];
}

type HospitalWalletsDataTableProps = {
  rows: HospitalWalletRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  sortState: SortState;
  selectedHospitalIds: Set<number>;
  recentChanges: ReadonlyMap<number, HospitalWalletBalanceChange>;
  submitting: boolean;
  onToggleSort: (field: SortField) => void;
  onToggleRow: (hospitalId: number, checked: boolean) => void;
  onToggleAllRows: (checked: boolean) => void;
  onOpenServicePointModal: (mode: HospitalWalletServicePointMode) => void;
  onOpenNoticeModal: () => void;
  onOpenRefundModal: () => void;
  directRefund: boolean;
  onGoPage: (page: number) => void;
};

export function HospitalWalletsDataTable({
  rows,
  meta,
  loading,
  refreshing,
  error,
  sortState,
  selectedHospitalIds,
  recentChanges,
  submitting,
  onToggleSort,
  onToggleRow,
  onToggleAllRows,
  onOpenServicePointModal,
  onOpenNoticeModal,
  onOpenRefundModal,
  directRefund,
  onGoPage,
}: HospitalWalletsDataTableProps) {
  const selectedCount = selectedHospitalIds.size;
  const selectableRows = React.useMemo(() => rows.filter((row) => row.hospitalId > 0 && !row.hospitalDeleted), [rows]);
  const allPageRowsSelected =
    selectableRows.length > 0 && selectableRows.every((row) => selectedHospitalIds.has(row.hospitalId));
  const controlsDisabled = loading || refreshing || submitting;
  const columns = React.useMemo(
    () =>
      buildColumns({
        sortState,
        selectedHospitalIds,
        allPageRowsSelected,
        controlsDisabled,
        recentChanges,
        onToggleSort,
        onToggleRow,
        onToggleAllRows,
      }),
    [
      allPageRowsSelected,
      controlsDisabled,
      onToggleAllRows,
      onToggleRow,
      onToggleSort,
      recentChanges,
      selectedHospitalIds,
      sortState,
    ],
  );
  const getRowClassName = React.useCallback(
    (row: HospitalWalletRow) =>
      "transition-colors duration-500 " + (recentChanges.has(row.hospitalId) ? "bg-emerald-50/90" : ""),
    [recentChanges],
  );

  return (
    <DataTable
      headerClassName="border-b border-gray-200"
      tableClassName="w-[1120px] min-w-[1120px] table-fixed"
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      getRowClassName={getRowClassName}
      loadingVariant="spinner"
      loadingLabel="병의원 충전금 목록 불러오는 중"
      loading={loading}
      refreshing={refreshing}
      error={error}
      meta={meta}
      onGoPage={onGoPage}
      emptyText="조건에 맞는 병의원 충전금 정보가 없습니다."
      rightActions={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <Can permission={HOSPITAL_WALLET_PERMISSIONS.serviceGrant}>
            <Button
              type="button"
              variant="brand"
              size="sm"
              className="h-9 px-4"
              disabled={selectedCount === 0 || controlsDisabled}
              onClick={() => onOpenServicePointModal("grant")}
            >
              서비스 지급
            </Button>
          </Can>
          <Can permission={HOSPITAL_WALLET_PERMISSIONS.serviceReclaim}>
            <Button
              type="button"
              variant="brandOutline"
              size="sm"
              className="h-9 px-4"
              disabled={selectedCount === 0 || controlsDisabled}
              onClick={() => onOpenServicePointModal("reclaim")}
            >
              서비스 회수
            </Button>
          </Can>
          <Can permission={HOSPITAL_WALLET_PERMISSIONS.refundRequest}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 px-4"
              disabled={selectedCount === 0 || controlsDisabled}
              onClick={onOpenRefundModal}
            >
              {directRefund ? "충전금 환불" : "충전금 환불 신청"}
            </Button>
          </Can>
          <Can permission={HOSPITAL_WALLET_PERMISSIONS.noticeSend}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 px-4"
              disabled={selectedCount === 0 || controlsDisabled}
              onClick={onOpenNoticeModal}
            >
              충전금 안내 발송
            </Button>
          </Can>
        </div>
      }
    />
  );
}
