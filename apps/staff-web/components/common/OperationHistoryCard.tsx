"use client";

import React, { type ReactNode } from "react";
import {
  Card,
  DataTable,
  Pagination,
  type BadgeColor,
  type DataTableColumn,
  type DataTableMeta,
} from "@beaulab/ui-admin";
import { AddCircleButton } from "@/components/common/AddCircleButton";
import { formatOperationHistoryValue } from "@/lib/common/operation-history";
import { reportStatusBadgeLabel } from "@/lib/common/report-status";
import {
  OperationHistoryActionBadge,
  OperationHistoryReason,
  normalizeOperationHistoryFieldLabel,
  operationHistoryDetailChanges,
  type OperationHistoryChangeLike,
  type OperationHistoryLike,
} from "@/components/common/OperationHistoryDisplay";

export type OperationHistoryListItem = OperationHistoryLike & {
  id: number;
  actor_label?: string | null;
  created_at?: string | null;
  changes?: OperationHistoryChangeLike[] | null;
};

type OperationHistoryCardProps = {
  histories: OperationHistoryListItem[];
  meta: DataTableMeta | null;
  loading: boolean;
  error?: string | null;
  onPageChange: (page: number) => void;
  cardClassName?: string;
  title?: string;
  variant?: "card" | "content";
  compactColumns?: boolean;
  formatDateTime: (value?: string | null) => string;
  actionLabelOverride?: (history: OperationHistoryLike, label: string) => string | null | undefined;
  statusLabel?: (status: string, fallbackLabel?: string) => string;
  statusBadgeColor?: (status: string) => BadgeColor;
  allowStatusLabel?: (status: string, fallbackLabel?: string) => string;
  changeValueDisplay?: (change: OperationHistoryChangeLike, side: "before" | "after") => ReactNode;
};

export function OperationHistoryCard({
  histories,
  meta,
  loading,
  error = null,
  onPageChange,
  cardClassName = "rounded-xl border border-gray-200 bg-white p-5",
  title = "히스토리",
  variant = "card",
  compactColumns = false,
  formatDateTime,
  actionLabelOverride,
  statusLabel,
  statusBadgeColor,
  allowStatusLabel,
  changeValueDisplay = defaultChangeValueDisplay,
}: OperationHistoryCardProps) {
  const [expandedHistoryIds, setExpandedHistoryIds] = React.useState<Set<number>>(() => new Set());
  const hasHistories = histories.length > 0;
  const toggleExpandedHistory = React.useCallback((historyId: number) => {
    setExpandedHistoryIds((current) => {
      const next = new Set(current);
      if (next.has(historyId)) next.delete(historyId);
      else next.add(historyId);
      return next;
    });
  }, []);

  const columns: DataTableColumn<OperationHistoryListItem>[] = [
    {
      key: "created_at",
      header: "일시",
      headerClassName: `${compactColumns ? "w-32" : "w-40"} px-3 text-left whitespace-nowrap`,
      cellClassName: "px-3 text-xs leading-5 whitespace-nowrap text-gray-600",
      render: (history) => formatDateTime(history.created_at),
    },
    {
      key: "actor",
      header: "담당자",
      headerClassName: `${compactColumns ? "w-24" : "w-32"} px-3 text-left`,
      cellClassName: "px-3 text-xs leading-5 break-words text-gray-600",
      render: (history) => history.actor_label || "-",
    },
    {
      key: "action",
      header: "유형",
      headerClassName: "w-20 px-3 text-left",
      cellClassName: "px-3 text-xs leading-5 break-words text-gray-600",
      render: (history) => <OperationHistoryActionBadge history={history} actionLabelOverride={actionLabelOverride} />,
    },
    {
      key: "content",
      header: "내용",
      cellClassName: "px-3 text-xs leading-5 break-words text-gray-600",
      render: (history) => {
        const canExpand = history.action === "UPDATED" && operationHistoryDetailChanges(history).length > 0;
        const isExpanded = expandedHistoryIds.has(history.id);
        return (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <OperationHistoryReason
                history={history}
                statusLabel={statusLabel}
                statusBadgeColor={statusBadgeColor}
                allowStatusLabel={allowStatusLabel}
              />
            </div>
            {canExpand ? (
              <AddCircleButton
                label={isExpanded ? "변경 상세 닫기" : "변경 상세 열기"}
                expanded={isExpanded}
                disabled={loading}
                onClick={() => toggleExpandedHistory(history.id)}
              />
            ) : null}
          </div>
        );
      },
    },
  ];

  const Container = variant === "card" ? Card : "div";
  return (
    <Container className={variant === "card" ? cardClassName : undefined}>
      {variant === "card" ? <h3 className="mb-5 text-sm font-bold text-gray-900">{title}</h3> : null}
      {error && hasHistories ? (
        <p role="alert" className="mb-3 text-xs text-error-500">
          {error}
        </p>
      ) : null}
      <div
        className={`max-h-64 overflow-y-auto ${loading && hasHistories ? "pointer-events-none opacity-60" : ""}`}
        aria-busy={loading}
      >
        <DataTable
          variant="embedded"
          tableClassName={`w-full table-fixed [&_td]:text-xs [&_td_p]:text-xs ${compactColumns ? "min-w-0! [overflow-wrap:anywhere]" : hasHistories ? "min-w-[540px]!" : ""}`}
          columns={columns}
          rows={histories}
          getRowKey={(history) => history.id}
          loading={loading && !hasHistories}
          skeletonRows={2}
          error={!hasHistories ? error : null}
          emptyText="등록된 히스토리가 없습니다."
          emptyTextClassName="text-xs"
          hideHeaderWhenEmpty
          renderExpandedRow={(history) =>
            history.action === "UPDATED" &&
            operationHistoryDetailChanges(history).length > 0 &&
            expandedHistoryIds.has(history.id) ? (
              <div className="space-y-3">
                {operationHistoryDetailChanges(history).map((change, index) => (
                  <div
                    key={`${history.id}-${change.field_key ?? index}`}
                    className="space-y-1 text-xs leading-5 text-gray-600"
                  >
                    <p className="font-semibold text-gray-900">
                      {normalizeOperationHistoryFieldLabel(change.field_label, change.field_key) || "변경 항목"}
                    </p>
                    <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2">
                      <span className="font-medium text-gray-500">변경 전</span>
                      <span className="break-words whitespace-pre-line">{changeValueDisplay(change, "before")}</span>
                    </div>
                    <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2">
                      <span className="font-medium text-brand-600">변경 후</span>
                      <span className="break-words whitespace-pre-line">{changeValueDisplay(change, "after")}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : null
          }
        />
      </div>
      {meta && hasHistories ? (
        <div className="flex justify-center pt-3">
          <Pagination
            currentPage={meta.current_page}
            totalPages={Math.max(1, meta.last_page)}
            onPageChange={onPageChange}
            disabled={loading}
          />
        </div>
      ) : null}
    </Container>
  );
}

function defaultChangeValueDisplay(change: OperationHistoryChangeLike, side: "before" | "after") {
  const display = side === "after" ? change.after_display : change.before_display;
  const value = side === "after" ? change.after_value : change.before_value;
  const formatted = formatOperationHistoryValue(value, display);
  return change.field_key === "report_status" ? reportStatusBadgeLabel(formatted, formatted) : formatted;
}
