"use client";

import React from "react";
import { cn } from "../../lib/utils";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "../ui/table";
import { Spinner } from "../ui/spinner/Spinner";
import Pagination from "./Pagination";

export type DataTableColumn<T> = {
  key: string;
  header: React.ReactNode;
  headerClassName?: string;
  cellClassName?: string;
  ariaSort?: React.AriaAttributes["aria-sort"];
  render: (row: T) => React.ReactNode;
};

export type DataTableMeta = {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
};

type DataTableProps<T> = {
  variant?: "card" | "embedded";
  stickyHeader?: boolean;
  headerClassName?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  rightActions?: React.ReactNode;
  toolbar?: React.ReactNode;
  footerLeft?: React.ReactNode;
  footerCenter?: React.ReactNode;
  footerRight?: React.ReactNode;
  hideFooterSummary?: boolean;
  hideHeaderWhenEmpty?: boolean;
  /** 제한된 높이의 패널에서 빈 목록·로딩·오류 영역을 남은 높이로 채운다. */
  fillHeight?: boolean;
  tableClassName?: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  loading?: boolean;
  loadingVariant?: "skeleton" | "spinner";
  loadingLabel?: string;
  error?: string | null;
  emptyText?: string;
  emptyTextClassName?: string;
  skeletonRows?: number;
  meta?: DataTableMeta | null;
  onGoPage?: (page: number) => void;
  refreshing?: boolean;
  onRowClick?: (row: T) => void;
  isRowClickable?: (row: T) => boolean;
  getRowClassName?: (row: T) => string | undefined;
  getRowPlaceholder?: (row: T) => React.ReactNode;
  renderExpandedRow?: (row: T) => React.ReactNode;
  getRowProps?: (row: T) => Pick<React.HTMLAttributes<HTMLTableRowElement>, "onDragOver" | "onDrop" | "onDragLeave">;
};

const DEFAULT_HEADER_CELL = "px-3 text-left";
const HEADER_CELL_STYLE =
  "h-10 border-r border-gray-200 bg-gray-50 py-1 align-middle font-semibold text-theme-xs text-gray-600 last:border-r-0";
const BODY_CELL_STYLE = "border-r border-gray-100 py-3 align-middle last:border-r-0";

function idColumnSpacing(key: string) {
  return key === "id" ? "w-[88px] min-w-[88px] max-w-[88px] px-5 text-left whitespace-nowrap lg:w-[88px]" : undefined;
}

function Skeleton({ className = "h-4 w-[70%]" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-gray-200/80 ${className}`} />;
}

type DataTableBodyContentProps<T> = {
  renderExpandedRow?: DataTableProps<T>["renderExpandedRow"];
  getRowProps?: DataTableProps<T>["getRowProps"];
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  loading: boolean;
  loadingVariant: "skeleton" | "spinner";
  loadingLabel: string;
  error: string | null;
  emptyText: string;
  emptyTextClassName?: string;
  skeletonRows: number;
  rowClickable: boolean;
  isRowClickable?: (row: T) => boolean;
  onRowClick: (row: T) => void;
  getRowClassName?: (row: T) => string | undefined;
  getRowPlaceholder?: (row: T) => React.ReactNode;
};

function DataTableBodyContentComponent<T>({
  renderExpandedRow,
  getRowProps,
  columns,
  rows,
  getRowKey,
  loading,
  loadingVariant,
  loadingLabel,
  error,
  emptyText,
  emptyTextClassName,
  skeletonRows,
  rowClickable,
  isRowClickable,
  onRowClick,
  getRowClassName,
  getRowPlaceholder,
}: DataTableBodyContentProps<T>) {
  const colCount = Math.max(1, columns.length);

  return (
    <TableBody className="divide-y divide-gray-100">
      {!loading && error ? (
        <TableRow>
          <TableCell className="px-5 py-12 text-center" colSpan={colCount}>
            <p className="text-theme-sm font-medium text-rose-600">{error}</p>
          </TableCell>
        </TableRow>
      ) : null}

      {loading ? (
        loadingVariant === "spinner" ? (
          <TableRow>
            <TableCell className="px-5 py-16" colSpan={colCount}>
              <div className="flex items-center justify-center">
                <Spinner className="size-8 text-brand-500" label={loadingLabel} />
              </div>
            </TableCell>
          </TableRow>
        ) : (
          Array.from({ length: skeletonRows }).map((_, rowIndex) => (
            <TableRow key={`sk-${rowIndex}`}>
              {columns.map((column, cellIndex) => (
                <TableCell
                  key={`${column.key}-${cellIndex}`}
                  className={cn(
                    column.cellClassName ?? "px-3 text-start",
                    BODY_CELL_STYLE,
                    idColumnSpacing(column.key),
                  )}
                >
                  <Skeleton className="h-4 w-[70%]" />
                </TableCell>
              ))}
            </TableRow>
          ))
        )
      ) : null}

      {!loading && !error && rows.length === 0 ? (
        <TableRow>
          <TableCell
            className={cn("px-5 py-10 text-center text-theme-sm text-gray-500", emptyTextClassName)}
            colSpan={colCount}
          >
            {emptyText}
          </TableCell>
        </TableRow>
      ) : null}

      {!loading && !error
        ? rows.map((row) => {
            const placeholder = getRowPlaceholder?.(row);
            const isPlaceholder = placeholder !== undefined && placeholder !== null;
            const clickable = rowClickable && !isPlaceholder && (isRowClickable?.(row) ?? true);
            const expandedContent = isPlaceholder ? null : renderExpandedRow?.(row);
            const rowClassName = cn(
              clickable &&
                "cursor-pointer hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-500 focus-visible:-outline-offset-2",
              getRowClassName?.(row),
            );

            return (
              <React.Fragment key={getRowKey(row)}>
                <TableRow
                  {...getRowProps?.(row)}
                  key={getRowKey(row)}
                  className={rowClassName}
                  tabIndex={clickable ? 0 : undefined}
                  onKeyDown={(event) => {
                    if (!clickable || event.target !== event.currentTarget || event.defaultPrevented) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onRowClick(row);
                    }
                  }}
                  onClick={clickable ? () => onRowClick(row) : undefined}
                >
                  {isPlaceholder ? (
                    <TableCell colSpan={colCount} className="px-5 py-4 text-center text-theme-sm text-gray-400">
                      {placeholder}
                    </TableCell>
                  ) : (
                    columns.map((column) => (
                      <TableCell
                        key={column.key}
                        className={cn(
                          column.cellClassName ?? "px-3 text-start",
                          BODY_CELL_STYLE,
                          idColumnSpacing(column.key),
                        )}
                      >
                        {column.render(row)}
                      </TableCell>
                    ))
                  )}
                </TableRow>
                {expandedContent != null ? (
                  <TableRow>
                    <TableCell colSpan={colCount} className="bg-gray-50 px-3 py-3">
                      {expandedContent}
                    </TableCell>
                  </TableRow>
                ) : null}
              </React.Fragment>
            );
          })
        : null}
    </TableBody>
  );
}

const DataTableBodyContent = React.memo(DataTableBodyContentComponent) as typeof DataTableBodyContentComponent;

export function DataTable<T>({
  renderExpandedRow,
  variant = "card",
  stickyHeader = variant === "card",
  toolbar,
  getRowProps,
  headerClassName,
  title,
  description,
  rightActions,
  footerLeft,
  footerCenter,
  footerRight,
  hideFooterSummary = false,
  hideHeaderWhenEmpty = false,
  fillHeight = false,
  tableClassName,
  columns,
  rows,
  getRowKey,
  loading = false,
  loadingVariant = "skeleton",
  loadingLabel = "로딩 중",
  error = null,
  emptyText = "데이터가 없습니다.",
  emptyTextClassName,
  skeletonRows = 6,
  meta = null,
  onGoPage,
  refreshing = false,
  onRowClick,
  isRowClickable,
  getRowClassName,
  getRowPlaceholder,
}: DataTableProps<T>) {
  const totalPages = Number(meta?.last_page ?? 0);
  const fillTableHeight =
    fillHeight && (Boolean(error) || rows.length === 0 || (loading && loadingVariant === "spinner"));
  const shouldShowFooter =
    Boolean(meta) || footerLeft !== undefined || footerCenter !== undefined || footerRight !== undefined;
  const showHeader = !hideHeaderWhenEmpty || rows.length > 0;
  const hasHeading = Boolean(title || description || rightActions);
  const handlePageChange = onGoPage ?? (() => undefined);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const onRowClickRef = React.useRef(onRowClick);
  const [showRightScrollHint, setShowRightScrollHint] = React.useState(false);
  React.useLayoutEffect(() => {
    onRowClickRef.current = onRowClick;
  }, [onRowClick]);
  const handleRowClick = React.useCallback((row: T) => onRowClickRef.current?.(row), []);
  const defaultFooterSummary = meta ? (
    <div className="text-sm text-gray-500">
      총 {meta.total.toLocaleString()}개 · {meta.current_page} / {Math.max(1, totalPages)} 페이지
    </div>
  ) : null;
  const defaultFooterPagination = meta ? (
    <Pagination
      currentPage={meta.current_page}
      totalPages={Math.max(1, totalPages)}
      onPageChange={handlePageChange}
      disabled={refreshing || !onGoPage}
    />
  ) : null;
  const hasCustomFooterLayout =
    footerLeft !== undefined || footerCenter !== undefined || footerRight !== undefined || hideFooterSummary;

  React.useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    let frameId: number | null = null;

    const updateScrollHint = () => {
      frameId = null;
      const maxScrollLeft = container.scrollWidth - container.clientWidth;
      const nextShowRightScrollHint = maxScrollLeft > 8 && container.scrollLeft < maxScrollLeft - 8;
      setShowRightScrollHint((prev) => (prev === nextShowRightScrollHint ? prev : nextShowRightScrollHint));
    };

    const scheduleScrollHintUpdate = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(updateScrollHint);
    };

    scheduleScrollHintUpdate();
    container.addEventListener("scroll", scheduleScrollHintUpdate, { passive: true });
    window.addEventListener("resize", scheduleScrollHintUpdate);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(scheduleScrollHintUpdate);
      resizeObserver.observe(container);

      const tableElement = container.querySelector("table");
      if (tableElement instanceof HTMLElement) {
        resizeObserver.observe(tableElement);
      }
    }

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      container.removeEventListener("scroll", scheduleScrollHintUpdate);
      window.removeEventListener("resize", scheduleScrollHintUpdate);
      resizeObserver?.disconnect();
    };
  }, [columns.length, error, loading, rows.length]);

  return (
    <div
      data-slot="data-table"
      data-variant={variant}
      data-has-header={showHeader}
      data-has-preamble={Boolean(toolbar) || hasHeading}
      data-has-footer={shouldShowFooter}
      className={cn(
        "@container/data-table relative overflow-hidden bg-white",
        fillHeight && "flex min-h-0 flex-1 flex-col",
        variant === "card" ? "rounded-lg border-x border-b border-gray-200" : "rounded-b-lg",
        variant === "card" && (Boolean(toolbar) || hasHeading || !showHeader) && "border-t",
      )}
    >
      {toolbar && (
        <div
          data-slot="data-table-toolbar"
          className={cn("px-4 py-4", (hasHeading || !showHeader) && "border-b border-gray-200")}
        >
          {toolbar}
        </div>
      )}
      {hasHeading && (
        <div
          data-slot="data-table-heading"
          className={cn(
            "flex items-center justify-between gap-3 px-4 py-4 sm:px-4",
            !showHeader && "border-b border-gray-200",
            headerClassName,
          )}
        >
          <div className="flex shrink-0 items-center gap-3">
            {title || description ? (
              <div>
                {title ? <h3 className="text-sm font-bold text-gray-900">{title}</h3> : null}
                {description ? <p className="mt-1 text-theme-xs text-gray-500">{description}</p> : null}
              </div>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-end gap-3">{rightActions}</div>
        </div>
      )}

      <div
        data-slot="data-table-content"
        className={cn(
          "relative",
          variant === "embedded" && showHeader && "border-x border-gray-200",
          fillHeight && "flex min-h-0 flex-1 flex-col",
        )}
      >
        <div
          ref={scrollContainerRef}
          className={cn("max-w-full overflow-x-auto", fillHeight && "flex min-h-0 flex-1 flex-col")}
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <Table
            data-slot="data-table-grid"
            className={cn(tableClassName ?? "w-max min-w-full", fillTableHeight && "h-full flex-1")}
            stickyHeader={stickyHeader}
            lastRowBorder={showHeader && (variant === "embedded" || shouldShowFooter)}
          >
            {showHeader && (
              <TableHeader topBorder className={fillTableHeight ? "h-10" : undefined}>
                <TableRow>
                  {columns.map((column) => (
                    <TableCell
                      key={column.key}
                      isHeader
                      aria-sort={column.ariaSort}
                      className={cn(
                        DEFAULT_HEADER_CELL,
                        column.headerClassName,
                        HEADER_CELL_STYLE,
                        idColumnSpacing(column.key),
                      )}
                    >
                      {column.header}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHeader>
            )}

            <DataTableBodyContent
              renderExpandedRow={renderExpandedRow}
              getRowProps={getRowProps}
              columns={columns}
              rows={rows}
              getRowKey={getRowKey}
              loading={loading}
              loadingVariant={loadingVariant}
              loadingLabel={loadingLabel}
              error={error}
              emptyText={emptyText}
              emptyTextClassName={emptyTextClassName}
              skeletonRows={skeletonRows}
              rowClickable={Boolean(onRowClick)}
              isRowClickable={isRowClickable}
              onRowClick={handleRowClick}
              getRowClassName={getRowClassName}
              getRowPlaceholder={getRowPlaceholder}
            />
          </Table>
        </div>
      </div>

      {shouldShowFooter ? (
        hasCustomFooterLayout ? (
          <div
            data-slot="data-table-footer"
            className="grid gap-3 px-5 py-3 @min-[960px]/data-table:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[960px]/data-table:items-center @min-[960px]/data-table:px-6"
          >
            <div className="min-w-0">
              {footerLeft === undefined ? (hideFooterSummary ? null : defaultFooterSummary) : footerLeft}
            </div>
            <div className="max-w-full justify-self-center">
              {footerCenter === undefined ? defaultFooterPagination : footerCenter}
            </div>
            <div className="justify-self-end empty:hidden @min-[960px]/data-table:block">{footerRight}</div>
          </div>
        ) : meta ? (
          <div
            data-slot="data-table-footer"
            className="grid gap-3 px-5 py-3 @min-[960px]/data-table:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[960px]/data-table:items-center @min-[960px]/data-table:px-6"
          >
            <div className="min-w-0">{defaultFooterSummary}</div>
            <div className="max-w-full justify-self-center">{defaultFooterPagination}</div>
            <div className="hidden @min-[960px]/data-table:block" />
          </div>
        ) : null
      ) : null}

      {showRightScrollHint ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-2 border-r border-slate-900/12 bg-gradient-to-l from-slate-900/14 via-slate-900/6 to-transparent"
        />
      ) : null}
    </div>
  );
}

export default DataTable;
