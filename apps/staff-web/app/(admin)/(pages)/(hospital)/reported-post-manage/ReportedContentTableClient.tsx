"use client";

import { useImmediateListFilters, isValidFilterRange } from "@/hooks/common/useImmediateListFilters";

import { ListBoard } from "@/components/common/ListBoard";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";

import React from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import type { DateRange } from "react-day-picker";
import { isApiSuccess } from "@beaulab/types";
import { SegmentedTabs, type DataTableMeta } from "@beaulab/ui-admin";

import { ReportedContentDataTable } from "@/components/reported-content/list/ReportedContentDataTable";
import { ReportedContentFilterPanel } from "@/components/reported-content/list/ReportedContentFilterPanel";
import { ReportedContentSummaryCards } from "@/components/reported-content/list/ReportedContentSummaryCards";
import { useListData } from "@/hooks/common/useListData";
import { api, isApiRequestCanceledError } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { reportedContentKindStatusPermission } from "@/lib/common/status-permissions";
import {
  DEFAULT_REPORTED_CONTENT_SORT,
  REPORTED_CONTENT_BOARD_CONFIGS,
  buildReportedContentPresetDateRange,
  buildReportedContentQuery,
  buildReportedContentQueryString,
  defaultReportedContentFilters,
  mapDateRangeToReportedContentFilter,
  nextReportedContentSortState,
  normalizeReportedContent,
  parseReportedContentTableState,
  type ReportedContentApiItem,
  type ReportedContentBoardMode,
  type ReportedContentBoardType,
  type ReportedContentDatePresetKey,
  type ReportedContentDateType,
  type ReportedContentFilters,
  type ReportedContentRow,
  type ReportedContentSortField,
  type ReportedContentSortState,
  type ReportedContentSummary,
  type ReportedContentSummaryCardKey,
} from "@/lib/reported-content/list";

const ReportedContentProcessModal = dynamic(() =>
  import("@/components/reported-content/list/ReportedContentProcessModal").then(
    (module) => module.ReportedContentProcessModal,
  ),
);
const ReportedContentReportsModal = dynamic(() =>
  import("@/components/reported-content/list/ReportedContentReportsModal").then(
    (module) => module.ReportedContentReportsModal,
  ),
);

type ReportedContentTableClientProps = {
  type: ReportedContentBoardType;
};

export function ReportedContentTableClient({ type }: ReportedContentTableClientProps) {
  const config = REPORTED_CONTENT_BOARD_CONFIGS[type];
  const supportsComments = Boolean(config.commentApiPath && config.commentKind);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);
  const [initialTableState] = React.useState(() =>
    parseReportedContentTableState(new URLSearchParams(searchParams.toString()), config),
  );
  const [initialBoard] = React.useState<ReportedContentBoardMode>(() =>
    supportsComments && searchParams.get("board") === "comments" ? "comments" : "posts",
  );

  const [activeBoard, setActiveBoard] = React.useState<ReportedContentBoardMode>(initialBoard);
  const [searchInput, setSearchInput] = React.useState(initialTableState.searchKeyword);
  const [searchKeyword, setSearchKeyword] = React.useState(initialTableState.searchKeyword);
  const [isDatePickerOpen, setIsDatePickerOpen] = React.useState(false);
  const [draftDateRange, setDraftDateRange] = React.useState<DateRange | undefined>(initialTableState.draftDateRange);
  const [draftFilters, setDraftFilters] = React.useState<ReportedContentFilters>(initialTableState.filters);
  const [appliedFilters, setAppliedFilters] = React.useState<ReportedContentFilters>(initialTableState.filters);
  const [sortState, setSortState] = React.useState<ReportedContentSortState>(initialTableState.sortState);
  const [page, setPage] = React.useState(initialTableState.page);
  const [summary, setSummary] = React.useState<ReportedContentSummary | null>(null);
  const [reportsModalRow, setReportsModalRow] = React.useState<ReportedContentRow | null>(null);
  const [processModalRow, setProcessModalRow] = React.useState<ReportedContentRow | null>(null);
  const activeKind = activeBoard === "comments" ? (config.commentKind ?? config.kind) : config.kind;
  const canUpdateStatus = hasPermission(getSession()?.auth, reportedContentKindStatusPermission(activeKind));
  const activeApiPath = activeBoard === "comments" ? (config.commentApiPath ?? config.apiPath) : config.apiPath;
  const showSummaryCards = config.showSummaryCards !== false;
  const activeSummaryKey = appliedFilters.summaryFilter || null;
  const isCommentKind = activeKind === "review-comment" || activeKind === "talk-comment";

  const query = React.useMemo(
    () =>
      buildReportedContentQuery({
        searchKeyword,
        appliedFilters,
        sortState,
        page,
      }),
    [appliedFilters, page, searchKeyword, sortState],
  );

  const queryString = React.useMemo(() => {
    const params = new URLSearchParams(buildReportedContentQueryString(query));
    if (activeBoard === "comments") params.set("board", "comments");
    else params.delete("board");

    return params.toString();
  }, [activeBoard, query]);
  const listRequest = React.useMemo(
    () => ({
      apiPath: activeApiPath,
      kind: activeKind,
      query,
    }),
    [activeApiPath, activeKind, query],
  );

  const fetchReportedContentRows = React.useCallback(
    async (request: typeof listRequest, signal: AbortSignal) => {
      const response = await api.get<ReportedContentApiItem[]>(request.apiPath, request.query, {
        signal,
        latestKey: "reported-content:list",
      });

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "신고게시물 목록 조회에 실패했습니다.");
      }

      const normalizedRows = response.data.map((item) => normalizeReportedContent(item, config, request.kind));
      const responseMeta = (response.meta as DataTableMeta | null) ?? null;

      return {
        rows: normalizedRows,
        meta: responseMeta
          ? {
              current_page: responseMeta.current_page,
              per_page: responseMeta.per_page,
              total: responseMeta.total,
              last_page: responseMeta.last_page,
            }
          : null,
      };
    },
    [config],
  );

  const {
    rows,
    meta,
    error,
    loading,
    refreshing,
    fetchList: fetchRows,
    resetList,
  } = useListData({
    cacheNamespace: `reported-content:${activeApiPath}:${activeKind}`,
    query: listRequest,
    fetchRows: fetchReportedContentRows,
    errorMessage: "신고게시물 목록 조회 중 오류가 발생했습니다.",
  });

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseReportedContentTableState(params, config);
      setSearchInput(next.searchKeyword);
      setSearchKeyword(next.searchKeyword);
      setDraftDateRange(next.draftDateRange);
      setDraftFilters(next.filters);
      setAppliedFilters(next.filters);
      setSortState(next.sortState);
      setPage(next.page);
      setActiveBoard(supportsComments && params.get("board") === "comments" ? "comments" : "posts");
    },
  });

  const fetchSummary = React.useCallback(async () => {
    if (!showSummaryCards) {
      setSummary(null);
      return;
    }

    try {
      const summaryQuery = query.target_author_id ? { target_author_id: query.target_author_id } : undefined;
      const response = await api.get<ReportedContentSummary>(`${activeApiPath}/summary`, summaryQuery, {
        latestKey: "reported-content:summary",
      });

      if (!isApiSuccess(response)) {
        return;
      }

      setSummary(response.data);
    } catch (error) {
      if (isApiRequestCanceledError(error)) return;

      setSummary(null);
    }
  }, [activeApiPath, query.target_author_id, showSummaryCards]);

  React.useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  React.useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;

      if (!datePickerRef.current?.contains(target)) {
        setIsDatePickerOpen(false);
      }
    };

    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const immediateFiltersValid = isValidFilterRange(draftFilters.reportCountMin, draftFilters.reportCountMax);
  useImmediateListFilters(
    draftFilters,
    appliedFilters,
    (next) => {
      setPage(1);
      setAppliedFilters(next);
    },
    immediateFiltersValid,
  );

  const applyFilters = React.useCallback(() => {
    if (!immediateFiltersValid) return;
    setSearchKeyword(searchInput.trim());
    setAppliedFilters(draftFilters);
    setPage(1);
  }, [draftFilters, searchInput, immediateFiltersValid]);

  const resetFilters = React.useCallback(() => {
    const defaultFilters = defaultReportedContentFilters(config);

    setSearchInput("");
    setSearchKeyword("");
    setDraftDateRange(undefined);
    setDraftFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
    setSortState(DEFAULT_REPORTED_CONTENT_SORT);
    setIsDatePickerOpen(false);
    setPage(1);
  }, [config]);

  const changeBoard = React.useCallback(
    (nextBoard: ReportedContentBoardMode) => {
      if (nextBoard === activeBoard || (nextBoard === "comments" && !supportsComments)) return;

      const defaultFilters = {
        ...defaultReportedContentFilters(config),
        targetAuthorId: appliedFilters.targetAuthorId,
      };

      setActiveBoard(nextBoard);
      setSearchInput("");
      setSearchKeyword("");
      setDraftDateRange(undefined);
      setDraftFilters(defaultFilters);
      setAppliedFilters(defaultFilters);
      setSortState(DEFAULT_REPORTED_CONTENT_SORT);
      setIsDatePickerOpen(false);
      setPage(1);
      setSummary(null);
      resetList();
    },
    [activeBoard, appliedFilters.targetAuthorId, config, resetList, supportsComments],
  );

  const applyDateRange = React.useCallback((nextRange?: DateRange) => {
    const mapped = mapDateRangeToReportedContentFilter(nextRange);

    setDraftDateRange(nextRange);
    setDraftFilters((prev) => ({
      ...prev,
      dateRange: mapped.label,
      startDate: mapped.startDate,
      endDate: mapped.endDate,
      summaryFilter: "",
    }));
  }, []);

  const applyDatePreset = React.useCallback(
    (preset: ReportedContentDatePresetKey) => {
      applyDateRange(buildReportedContentPresetDateRange(preset));
    },
    [applyDateRange],
  );

  const changeDraftFilter = React.useCallback(
    <K extends keyof ReportedContentFilters>(key: K, value: ReportedContentFilters[K]) => {
      setDraftFilters((prev) => ({
        ...prev,
        [key]: value,
        summaryFilter: "",
      }));
    },
    [],
  );

  const applySummaryFilter = React.useCallback(
    (key: ReportedContentSummaryCardKey) => {
      const defaultFilters: ReportedContentFilters = {
        ...defaultReportedContentFilters(config),
        targetAuthorId: appliedFilters.targetAuthorId,
        summaryFilter: activeSummaryKey === key ? "" : key,
      };

      setSearchInput("");
      setSearchKeyword("");
      setDraftDateRange(undefined);
      setDraftFilters(defaultFilters);
      setAppliedFilters(defaultFilters);
      setSortState(DEFAULT_REPORTED_CONTENT_SORT);
      setIsDatePickerOpen(false);
      setPage(1);
    },
    [activeSummaryKey, appliedFilters.targetAuthorId, config],
  );

  const toggleSort = React.useCallback((field: ReportedContentSortField) => {
    setSortState((prev) => nextReportedContentSortState(prev, field));
    setPage(1);
  }, []);

  const openDetail = React.useCallback(
    (row: ReportedContentRow) => {
      if (!row.detailPath) return;

      const [detailPath, detailQuery = ""] = row.detailPath.split("?");
      const params = new URLSearchParams(detailQuery);
      params.set("returnTo", queryString ? `${config.listPath}?${queryString}` : config.listPath);
      router.push(`${detailPath}?${params.toString()}`);
    },
    [config.listPath, queryString, router],
  );

  const refreshAfterProcess = React.useCallback(() => {
    void Promise.all([fetchRows(true), fetchSummary()]);
  }, [fetchRows, fetchSummary]);

  return (
    <div className="min-w-0 space-y-4">
      {supportsComments ? (
        <SegmentedTabs
          items={[
            { value: "posts", label: "게시글" },
            { value: "comments", label: "댓글" },
          ]}
          value={activeBoard}
          onValueChange={changeBoard}
          variant="brand"
          size="lg"
          className="w-fit"
        />
      ) : null}
      <ListBoard>
        {showSummaryCards ? (
          <ReportedContentSummaryCards summary={summary} activeKey={activeSummaryKey} onSelect={applySummaryFilter} />
        ) : null}
        <ReportedContentFilterPanel
          searchInput={searchInput}
          draftFilters={draftFilters}
          draftDateRange={draftDateRange}
          isDatePickerOpen={isDatePickerOpen}
          datePickerRef={datePickerRef}
          onSearchChange={setSearchInput}
          onDateTypeChange={(value) => changeDraftFilter("dateType", value as ReportedContentDateType)}
          onToggleDatePicker={() => setIsDatePickerOpen((prev) => !prev)}
          onApplyDateRange={applyDateRange}
          onApplyDatePreset={applyDatePreset}
          onReportReasonChange={(value) => changeDraftFilter("reportReason", value)}
          onReportCountMinChange={(value) => changeDraftFilter("reportCountMin", value)}
          onReportCountMaxChange={(value) => changeDraftFilter("reportCountMax", value)}
          onVisibilityChange={(value) => changeDraftFilter("visibilityStatus", value)}
          onReportStatusChange={(value) => changeDraftFilter("reportStatus", value)}
          onWarningStatusChange={(value) => changeDraftFilter("warningStatus", value)}
          onApplyFilters={applyFilters}
          onResetFilters={resetFilters}
          dateTypeOptions={config.dateTypeOptions}
          reportStatusOptions={config.statusOptions}
          searchInputPlaceholder={config.searchInputPlaceholder}
          reportStatusLabel={config.statusLabel}
          showVisibilityFilter={config.showVisibilityFilter ?? true}
          showReportStatusFilter={config.showReportStatusFilter ?? true}
          showReportCountFilter={config.showReportCountFilter ?? true}
          showWarningFilter={config.showWarningFilter ?? true}
        />
        <ReportedContentDataTable
          kind={activeKind}
          rows={rows}
          meta={meta}
          loading={loading}
          refreshing={refreshing}
          error={error}
          sortState={sortState}
          onToggleSort={toggleSort}
          onGoPage={setPage}

          onOpenDetail={isCommentKind ? undefined : openDetail}
          onOpenReports={isCommentKind ? setReportsModalRow : undefined}
          onOpenProcess={isCommentKind && canUpdateStatus ? setProcessModalRow : undefined}
        />
      </ListBoard>
      {reportsModalRow ? (
        <ReportedContentReportsModal row={reportsModalRow} onClose={() => setReportsModalRow(null)} />
      ) : null}
      {canUpdateStatus && processModalRow ? (
        <ReportedContentProcessModal
          row={processModalRow}
          onClose={() => setProcessModalRow(null)}
          onProcessed={refreshAfterProcess}
        />
      ) : null}
    </div>
  );
}
