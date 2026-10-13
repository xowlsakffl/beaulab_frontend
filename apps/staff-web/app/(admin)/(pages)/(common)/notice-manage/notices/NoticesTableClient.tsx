"use client";

import { useImmediateListFilters } from "@/hooks/common/useImmediateListFilters";

import { ListBoard } from "@/components/common/ListBoard";
import { replaceCurrentPageUrl } from "@/lib/common/navigation/replaceCurrentPageUrl";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { isApiSuccess } from "@beaulab/types";
import type { DataTableMeta } from "@beaulab/ui-admin";
import { NOTICE_CHANNEL_OPTIONS, NOTICE_STATUS_OPTIONS } from "@/lib/notice/options";
import type { DateRange } from "react-day-picker";

import { NoticesDataTable } from "@/components/notice/list/NoticesDataTable";
import { NoticesFilterPanel } from "@/components/notice/list/NoticesFilterPanel";
import { useListData } from "@/hooks/common/useListData";
import { api } from "@/lib/common/api";
import {
  buildPresetDateRange,
  buildNoticesQuery,
  buildNoticesReturnToPath,
  buildNoticesQueryString,
  DATE_PRESET_OPTIONS,
  DEFAULT_FILTERS,
  mapDateRangeToFilter,
  nextSortState,
  normalizeNotice,
  normalizeRangeDate,
  parseNoticesTableState,
  type DatePresetKey,
  type Filters,
  type NoticeApiItem,
  type SortField,
  type SortState,
} from "@/lib/notice/list";

export default function NoticesTableClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [initialTableState] = React.useState(() =>
    parseNoticesTableState(new URLSearchParams(searchParams.toString())),
  );

  const [searchInput, setSearchInput] = React.useState(initialTableState.searchKeyword);
  const [searchKeyword, setSearchKeyword] = React.useState(initialTableState.searchKeyword);
  const [draftFilters, setDraftFilters] = React.useState<Filters>(initialTableState.filters);
  const [appliedFilters, setAppliedFilters] = React.useState<Filters>(initialTableState.filters);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = React.useState(false);
  const [isChannelDropdownOpen, setIsChannelDropdownOpen] = React.useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = React.useState(false);
  const [draftDateRange, setDraftDateRange] = React.useState<DateRange | undefined>(initialTableState.draftDateRange);
  const statusDropdownRef = React.useRef<HTMLDivElement | null>(null);
  const channelDropdownRef = React.useRef<HTMLDivElement | null>(null);
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);
  const [sortState, setSortState] = React.useState<SortState>(initialTableState.sortState);
  const [page, setPage] = React.useState(initialTableState.page);

  const [highlightedRowId, setHighlightedRowId] = React.useState<number | null>(null);

  const query = React.useMemo(
    () =>
      buildNoticesQuery({
        searchKeyword,
        appliedFilters,
        sortState,
        page,
      }),
    [appliedFilters, page, searchKeyword, sortState],
  );

  const queryString = React.useMemo(() => buildNoticesQueryString(query), [query]);
  const buildReturnToPath = React.useCallback(() => buildNoticesReturnToPath(pathname, query), [pathname, query]);

  const fetchNoticeRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<NoticeApiItem[]>("/notices", nextQuery, { signal, latestKey: "notices:list" });
    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "공지사항 목록 조회에 실패했습니다.");
    }

    const responseMeta = (response.meta as DataTableMeta | null) ?? null;

    return {
      rows: response.data.map(normalizeNotice),
      meta: responseMeta
        ? {
            current_page: responseMeta.current_page,
            per_page: responseMeta.per_page,
            total: responseMeta.total,
            last_page: responseMeta.last_page,
          }
        : null,
    };
  }, []);

  const { rows, meta, error, loading, refreshing } = useListData({
    cacheNamespace: "notices",
    query,
    fetchRows: fetchNoticeRows,
    errorMessage: "공지사항 목록 조회 중 오류가 발생했습니다.",
  });

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseNoticesTableState(params);
      setSearchInput(next.searchKeyword);
      setSearchKeyword(next.searchKeyword);
      setDraftFilters(next.filters);
      setAppliedFilters(next.filters);
      setDraftDateRange(next.draftDateRange);
      setSortState(next.sortState);
      setPage(next.page);
    },
  });

  React.useEffect(() => {
    const highlightParam = searchParams.get("highlight");
    if (!highlightParam) return;

    const parsedHighlightId = Number(highlightParam);
    if (!Number.isFinite(parsedHighlightId)) return;

    setHighlightedRowId(parsedHighlightId);

    const nextSearchParams = new URLSearchParams(searchParams.toString());
    nextSearchParams.delete("highlight");

    const nextQuery = nextSearchParams.toString();
    replaceCurrentPageUrl(nextQuery ? `${pathname}?${nextQuery}` : pathname);
  }, [pathname, searchParams]);

  React.useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      if (!statusDropdownRef.current?.contains(event.target as Node)) {
        setIsStatusDropdownOpen(false);
      }

      if (!channelDropdownRef.current?.contains(event.target as Node)) {
        setIsChannelDropdownOpen(false);
      }

      if (!datePickerRef.current?.contains(event.target as Node)) {
        setIsDatePickerOpen(false);
      }
    };

    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const immediateFiltersValid = true;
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
    setPage(1);
    setSearchKeyword(searchInput.trim());
    setAppliedFilters({
      statuses: [...draftFilters.statuses],
      channels: [...draftFilters.channels],
      dateRange: draftFilters.dateRange,
      startDate: draftFilters.startDate,
      endDate: draftFilters.endDate,
    });
  }, [draftFilters, searchInput, immediateFiltersValid]);

  const resetFilters = React.useCallback(() => {
    setPage(1);
    setSearchInput("");
    setSearchKeyword("");
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setDraftDateRange(undefined);
    setIsStatusDropdownOpen(false);
    setIsChannelDropdownOpen(false);
    setIsDatePickerOpen(false);
  }, []);

  const applyDateRange = React.useCallback(
    (
      nextRange?: DateRange,
      options?: {
        closePicker?: boolean;
      },
    ) => {
      const normalizedRange =
        nextRange?.from || nextRange?.to
          ? {
              from: nextRange?.from ? normalizeRangeDate(nextRange.from) : undefined,
              to: nextRange?.to ? normalizeRangeDate(nextRange.to) : undefined,
            }
          : undefined;
      const mapped = mapDateRangeToFilter(normalizedRange);

      setDraftDateRange(normalizedRange);
      setDraftFilters((prev) => ({
        ...prev,
        dateRange: mapped.label,
        startDate: mapped.startDate,
        endDate: mapped.endDate,
      }));
      if (options?.closePicker) setIsDatePickerOpen(false);
    },
    [],
  );

  const applyDatePreset = React.useCallback(
    (preset: DatePresetKey) => {
      applyDateRange(buildPresetDateRange(preset), { closePicker: true });
    },
    [applyDateRange],
  );

  const handleToggleStatus = React.useCallback((value: string) => {
    setDraftFilters((prev) => ({
      ...prev,
      statuses: prev.statuses.includes(value)
        ? prev.statuses.filter((item) => item !== value)
        : [...prev.statuses, value],
    }));
  }, []);

  const handleToggleChannel = React.useCallback((value: string) => {
    setDraftFilters((prev) => ({
      ...prev,
      channels: prev.channels.includes(value)
        ? prev.channels.filter((item) => item !== value)
        : [...prev.channels, value],
    }));
  }, []);

  const handleToggleAllStatuses = React.useCallback(() => {
    setDraftFilters((prev) => ({
      ...prev,
      statuses:
        prev.statuses.length === NOTICE_STATUS_OPTIONS.length
          ? []
          : NOTICE_STATUS_OPTIONS.map((option) => option.value),
    }));
  }, []);

  const handleToggleAllChannels = React.useCallback(() => {
    setDraftFilters((prev) => ({
      ...prev,
      channels:
        prev.channels.length === NOTICE_CHANNEL_OPTIONS.length
          ? []
          : NOTICE_CHANNEL_OPTIONS.map((option) => option.value),
    }));
  }, []);

  const handleToggleSort = React.useCallback((field: SortField) => {
    setPage(1);
    setSortState((prev) => nextSortState(prev, field));
  }, []);

  return (
    <div className="min-w-0 space-y-4">
      <ListBoard>
        <NoticesFilterPanel
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          draftStatuses={draftFilters.statuses}
          draftChannels={draftFilters.channels}
          draftDateLabel={draftFilters.dateRange}
          isStatusDropdownOpen={isStatusDropdownOpen}
          isChannelDropdownOpen={isChannelDropdownOpen}
          isDatePickerOpen={isDatePickerOpen}
          statusDropdownRef={statusDropdownRef}
          channelDropdownRef={channelDropdownRef}
          datePickerRef={datePickerRef}
          statusOptions={NOTICE_STATUS_OPTIONS}
          channelOptions={NOTICE_CHANNEL_OPTIONS}
          datePresetOptions={DATE_PRESET_OPTIONS}
          draftDateRange={draftDateRange}
          onToggleStatusDropdown={() => {
            setIsChannelDropdownOpen(false);
            setIsDatePickerOpen(false);
            setIsStatusDropdownOpen((prev) => !prev);
          }}
          onToggleChannelDropdown={() => {
            setIsStatusDropdownOpen(false);
            setIsDatePickerOpen(false);
            setIsChannelDropdownOpen((prev) => !prev);
          }}
          onToggleDatePicker={() => {
            setIsStatusDropdownOpen(false);
            setIsChannelDropdownOpen(false);
            setIsDatePickerOpen((prev) => !prev);
          }}
          onToggleStatus={handleToggleStatus}
          onToggleChannel={handleToggleChannel}
          onToggleAllStatuses={handleToggleAllStatuses}
          onToggleAllChannels={handleToggleAllChannels}
          onApplyDateRange={applyDateRange}
          onApplyDatePreset={applyDatePreset}
          onApplyFilters={applyFilters}
          onResetFilters={resetFilters}
          onOpenCreate={() =>
            router.push(`/notice-manage/notices/new?returnTo=${encodeURIComponent(buildReturnToPath())}`)
          }
        />

        <NoticesDataTable
          rows={rows}
          meta={meta}
          loading={loading}
          refreshing={refreshing}
          error={error}
          highlightedRowId={highlightedRowId}
          sortState={sortState}
          onToggleSort={handleToggleSort}
          onGoPage={setPage}
          onRowClick={(row) => {
            const returnTo = buildReturnToPath();
            router.push(`/notice-manage/notices/${row.id}?returnTo=${encodeURIComponent(returnTo)}`);
          }}
        />
      </ListBoard>
    </div>
  );
}
