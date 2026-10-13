"use client";

import { useImmediateListFilters, isValidFilterRange } from "@/hooks/common/useImmediateListFilters";

import { ListBoard } from "@/components/common/ListBoard";
import { replaceCurrentPageUrl } from "@/lib/common/navigation/replaceCurrentPageUrl";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { isApiSuccess } from "@beaulab/types";
import { type DataTableMeta } from "@beaulab/ui-admin";

import { VideosDataTable } from "@/components/video/list/VideosDataTable";
import { VideosFilterPanel } from "@/components/video/list/VideosFilterPanel";
import { VideosSummaryCards } from "@/components/video/list/VideosSummaryCards";
import { useListData } from "@/hooks/common/useListData";
import { api, isApiRequestCanceledError } from "@/lib/common/api";
import { CATEGORY_DOMAINS, type CategoryApiItem } from "@/lib/common/category";
import { fetchCategorySelectorItems } from "@/lib/common/category-selector";
import {
  DEFAULT_FILTERS,
  VIDEO_CATEGORY_USAGES,
  VIDEO_REPORT_STATUS_OPTIONS,
  buildPresetDateRange,
  buildVideosQuery,
  buildVideosReturnToPath,
  buildVideosQueryString,
  mapDateRangeToFilter,
  nextSortState,
  normalizeNumberBound,
  normalizeRangeDate,
  normalizeVideo,
  parseVideosTableState,
  type DatePresetKey,
  type Filters,
  type SortField,
  type SortState,
  type VideoApiItem,
  type VideoMetric,
  type VideoSummary,
  type VideoSummaryFilter,
} from "@/lib/video/list";

type SelectOption = {
  value: string;
  label: string;
};

function cloneDefaultFilters(): Filters {
  return {
    ...DEFAULT_FILTERS,
    categoryIds: [...DEFAULT_FILTERS.categoryIds],
    reportStatuses: [...DEFAULT_FILTERS.reportStatuses],
  };
}

function cloneFilters(filters: Filters): Filters {
  return {
    ...filters,
    categoryIds: [...filters.categoryIds],
    reportStatuses: [...filters.reportStatuses],
  };
}

function buildSummaryFilterState(key: VideoSummaryFilter): Filters {
  return {
    ...cloneDefaultFilters(),
    summaryFilter: key,
  };
}

function resolveActiveSummaryKey(filters: Filters): VideoSummaryFilter | null {
  return filters.summaryFilter || null;
}

export default function VideosTableClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [initialTableState] = React.useState(() => parseVideosTableState(new URLSearchParams(searchParams.toString())));

  const [searchInput, setSearchInput] = React.useState(initialTableState.searchKeyword);
  const [searchKeyword, setSearchKeyword] = React.useState(initialTableState.searchKeyword);
  const [draftFilters, setDraftFilters] = React.useState<Filters>(initialTableState.filters);
  const [appliedFilters, setAppliedFilters] = React.useState<Filters>(initialTableState.filters);
  const [draftDateRange, setDraftDateRange] = React.useState<DateRange | undefined>(initialTableState.draftDateRange);
  const [isDatePickerOpen, setIsDatePickerOpen] = React.useState(false);
  const [isReportStatusDropdownOpen, setIsReportStatusDropdownOpen] = React.useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = React.useState(false);
  const [sortState, setSortState] = React.useState<SortState>(initialTableState.sortState);
  const [page, setPage] = React.useState(initialTableState.page);
  const [summary, setSummary] = React.useState<VideoSummary | null>(null);
  const [categoryItems, setCategoryItems] = React.useState<CategoryApiItem[]>([]);
  const [highlightedRowId, setHighlightedRowId] = React.useState<number | null>(null);
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);
  const reportStatusDropdownRef = React.useRef<HTMLDivElement | null>(null);
  const categoryDropdownRef = React.useRef<HTMLDivElement | null>(null);

  const query = React.useMemo(
    () =>
      buildVideosQuery({
        searchKeyword,
        appliedFilters,
        sortState,
        page,
      }),
    [appliedFilters, page, searchKeyword, sortState],
  );

  const queryString = React.useMemo(() => buildVideosQueryString(query), [query]);
  const activeSummaryKey = React.useMemo(() => resolveActiveSummaryKey(appliedFilters), [appliedFilters]);
  const buildReturnToPath = React.useCallback(() => buildVideosReturnToPath(pathname, query), [pathname, query]);

  const categoryOptions = React.useMemo<SelectOption[]>(
    () => [
      ...categoryItems.map((item) => ({
        value: String(item.id),
        label: item.full_path?.trim() || item.name,
      })),
    ],
    [categoryItems],
  );

  const fetchVideoRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<VideoApiItem[]>("/videos", nextQuery, { signal, latestKey: "videos:list" });
    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "동영상 목록 조회에 실패했습니다.");
    }

    return {
      rows: response.data.map(normalizeVideo),
      meta: (response.meta as DataTableMeta | null) ?? null,
    };
  }, []);

  const { rows, meta, error, loading, refreshing } = useListData({
    cacheNamespace: "videos",
    query,
    fetchRows: fetchVideoRows,
    errorMessage: "동영상 목록 조회 중 오류가 발생했습니다.",
  });

  const fetchSummary = React.useCallback(async () => {
    try {
      const response = await api.get<VideoSummary>("/videos/summary", undefined, {
        latestKey: "videos:summary",
      });

      if (!isApiSuccess(response)) {
        return;
      }

      setSummary(response.data);
    } catch (error) {
      if (isApiRequestCanceledError(error)) return;

      setSummary(null);
    }
  }, []);

  const fetchCategoryItems = React.useCallback(
    async (params: Record<string, string | number>): Promise<CategoryApiItem[]> => {
      return fetchCategorySelectorItems({
        domain: CATEGORY_DOMAINS.HOSPITAL_MEDICAL,
        usage: typeof params.usage === "string" ? params.usage : null,
        parentId: params.parent_id ?? null,
        perPage: 100,
      });
    },
    [],
  );

  const loadCategories = React.useCallback(async () => {
    try {
      const groupedItems = await Promise.all(VIDEO_CATEGORY_USAGES.map((usage) => fetchCategoryItems({ usage })));
      const uniqueItems = new Map<number, CategoryApiItem>();

      groupedItems.flat().forEach((item) => {
        uniqueItems.set(item.id, item);
      });

      setCategoryItems(Array.from(uniqueItems.values()));
    } catch {
      setCategoryItems([]);
    }
  }, [fetchCategoryItems]);

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseVideosTableState(params);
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
    void loadCategories();
  }, [loadCategories]);

  React.useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  React.useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      if (!datePickerRef.current?.contains(event.target as Node)) {
        setIsDatePickerOpen(false);
      }
      if (!reportStatusDropdownRef.current?.contains(event.target as Node)) {
        setIsReportStatusDropdownOpen(false);
      }
      if (!categoryDropdownRef.current?.contains(event.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const immediateFiltersValid = isValidFilterRange(draftFilters.metricMin, draftFilters.metricMax);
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
    setIsCategoryDropdownOpen(false);
    setPage(1);
    setSearchKeyword(searchInput.trim());
    setAppliedFilters({
      ...cloneFilters(draftFilters),
      metricMin: normalizeNumberBound(draftFilters.metricMin),
      metricMax: normalizeNumberBound(draftFilters.metricMax),
    });
  }, [draftFilters, searchInput, immediateFiltersValid]);

  const resetFilters = React.useCallback(() => {
    const defaultFilters = cloneDefaultFilters();

    setPage(1);
    setSearchInput("");
    setSearchKeyword("");
    setDraftFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
    setDraftDateRange(undefined);
    setIsDatePickerOpen(false);
    setIsReportStatusDropdownOpen(false);
    setIsCategoryDropdownOpen(false);
  }, []);

  const applySummaryFilter = React.useCallback(
    (key: VideoSummaryFilter) => {
      const nextFilters = activeSummaryKey === key ? cloneDefaultFilters() : buildSummaryFilterState(key);

      setPage(1);
      setSearchInput("");
      setSearchKeyword("");
      setDraftFilters(nextFilters);
      setAppliedFilters(nextFilters);
      setDraftDateRange(undefined);
      setIsDatePickerOpen(false);
      setIsReportStatusDropdownOpen(false);
      setIsCategoryDropdownOpen(false);
    },
    [activeSummaryKey],
  );

  const applyDateRange = React.useCallback((nextRange?: DateRange) => {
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
  }, []);

  const applyDatePreset = React.useCallback(
    (preset: DatePresetKey) => {
      applyDateRange(buildPresetDateRange(preset));
      setIsDatePickerOpen(false);
    },
    [applyDateRange],
  );

  const toggleReportStatus = React.useCallback((value: string) => {
    setDraftFilters((prev) => {
      const exists = prev.reportStatuses.includes(value);

      return {
        ...prev,
        reportStatuses: exists ? prev.reportStatuses.filter((item) => item !== value) : [...prev.reportStatuses, value],
      };
    });
  }, []);

  const toggleAllReportStatus = React.useCallback(() => {
    setDraftFilters((prev) => ({
      ...prev,
      reportStatuses:
        prev.reportStatuses.length === VIDEO_REPORT_STATUS_OPTIONS.length
          ? []
          : VIDEO_REPORT_STATUS_OPTIONS.map((option) => option.value),
    }));
  }, []);

  const handleToggleSort = React.useCallback((field: SortField) => {
    setPage(1);
    setSortState((prev) => nextSortState(prev, field));
  }, []);

  const handleGoPage = React.useCallback((nextPage: number) => {
    setPage(nextPage);
  }, []);

  return (
    <div className="min-w-0 space-y-4">
      <ListBoard>
        <VideosSummaryCards summary={summary} activeKey={activeSummaryKey} onSelect={applySummaryFilter} />

        <VideosFilterPanel
          searchInput={searchInput}
          draftFilters={draftFilters}
          draftDateRange={draftDateRange}
          categoryOptions={categoryOptions}
          isCategoryDropdownOpen={isCategoryDropdownOpen}
          categoryDropdownRef={categoryDropdownRef}
          onToggleCategoryDropdown={() => {
            setIsDatePickerOpen(false);
            setIsReportStatusDropdownOpen(false);
            setIsCategoryDropdownOpen((open) => !open);
          }}
          isDatePickerOpen={isDatePickerOpen}
          isReportStatusDropdownOpen={isReportStatusDropdownOpen}
          datePickerRef={datePickerRef}
          reportStatusDropdownRef={reportStatusDropdownRef}
          onSearchChange={setSearchInput}
          onToggleDatePicker={() => {
            setIsCategoryDropdownOpen(false);
            setIsReportStatusDropdownOpen(false);
            setIsDatePickerOpen((prev) => !prev);
          }}
          onToggleReportStatusDropdown={() => {
            setIsCategoryDropdownOpen(false);
            setIsDatePickerOpen(false);
            setIsReportStatusDropdownOpen((prev) => !prev);
          }}
          onApplyDateRange={applyDateRange}
          onApplyDatePreset={applyDatePreset}
          onCategoryChange={(value) =>
            setDraftFilters((prev) => ({
              ...prev,
              categoryIds: prev.categoryIds.includes(value)
                ? prev.categoryIds.filter((id) => id !== value)
                : [...prev.categoryIds, value],
            }))
          }
          onToggleAllCategories={() =>
            setDraftFilters((prev) => ({
              ...prev,
              categoryIds: categoryOptions.every((option) => prev.categoryIds.includes(option.value))
                ? []
                : categoryOptions.map((option) => option.value),
            }))
          }
          onHospitalStatusChange={(value) => setDraftFilters((prev) => ({ ...prev, hospitalStatus: value }))}
          onToggleReportStatus={toggleReportStatus}
          onToggleAllReportStatus={toggleAllReportStatus}
          onMetricChange={(value: VideoMetric) =>
            setDraftFilters((prev) => ({
              ...prev,
              metric: value,
            }))
          }
          onMetricMinChange={(value) => setDraftFilters((prev) => ({ ...prev, metricMin: value }))}
          onMetricMaxChange={(value) => setDraftFilters((prev) => ({ ...prev, metricMax: value }))}
          onAdminStatusChange={(value) => setDraftFilters((prev) => ({ ...prev, adminStatus: value }))}
          onApplyFilters={applyFilters}
          onResetFilters={resetFilters}
        />

        <VideosDataTable
          rows={rows}
          meta={meta}
          loading={loading}
          refreshing={refreshing}
          error={error}
          highlightedRowId={highlightedRowId}
          sortState={sortState}
          onToggleSort={handleToggleSort}

          onGoPage={handleGoPage}
          onRowClick={(row) => {
            const returnTo = buildReturnToPath();
            router.push(`/video-manage/videos/${row.id}?returnTo=${encodeURIComponent(returnTo)}`);
          }}
        />
      </ListBoard>
    </div>
  );
}
