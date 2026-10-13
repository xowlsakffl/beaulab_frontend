"use client";

import { useImmediateListFilters } from "@/hooks/common/useImmediateListFilters";

import { ListBoard } from "@/components/common/ListBoard";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";

import React from "react";
import type { DateRange } from "react-day-picker";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { HospitalEntriesDataTable } from "@/components/hospital-entry/list/HospitalEntriesDataTable";
import { HospitalEntriesFilterPanel } from "@/components/hospital-entry/list/HospitalEntriesFilterPanel";
import {
  HospitalEntriesSummaryCards,
  type HospitalEntrySummaryCardKey,
} from "@/components/hospital-entry/list/HospitalEntriesSummaryCards";
import { useListData } from "@/hooks/common/useListData";
import { api, isApiRequestCanceledError } from "@/lib/common/api";
import {
  DEFAULT_FILTERS,
  HOSPITAL_ENTRY_ALLOW_STATUS_OPTIONS,
  HOSPITAL_ENTRIES_PER_PAGE,
  buildHospitalEntriesQuery,
  buildHospitalEntriesQueryString,
  buildPresetDateRange,
  mapDateRangeToFilter,
  nextSortState,
  normalizeHospitalEntry,
  normalizeHospitalEntrySummary,
  parseHospitalEntriesTableState,
  type DateFilterKey,
  type DatePresetKey,
  type Filters,
  type HospitalEntryApiItem,
  type HospitalEntrySummary,
  type HospitalEntrySummaryApiResponse,
  type SortField,
  type SortState,
} from "@/lib/hospital-entry/list";
import { isApiSuccess } from "@beaulab/types";
import type { DataTableMeta } from "@beaulab/ui-admin";

function buildSummaryFilters(key: HospitalEntrySummaryCardKey): Filters {
  const status = {
    pending: "PENDING",
    reviewing: "REVIEWING",
    approved: "APPROVED",
    rejected: "REJECTED",
  }[key];

  return {
    ...DEFAULT_FILTERS,
    allowStatuses: [status],
  };
}

function resolveActiveSummaryKey(filters: Filters): HospitalEntrySummaryCardKey | null {
  if (filters.dateRange || filters.startDate || filters.endDate) return null;
  if (filters.allowStatuses.length !== 1) return null;

  if (filters.allowStatuses[0] === "PENDING") return "pending";
  if (filters.allowStatuses[0] === "REVIEWING") return "reviewing";
  if (filters.allowStatuses[0] === "APPROVED") return "approved";
  if (filters.allowStatuses[0] === "REJECTED") return "rejected";

  return null;
}

export default function HospitalEntriesTableClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [initialTableState] = React.useState(() =>
    parseHospitalEntriesTableState(new URLSearchParams(searchParams.toString())),
  );

  const [searchInput, setSearchInput] = React.useState(initialTableState.searchKeyword);
  const [searchKeyword, setSearchKeyword] = React.useState(initialTableState.searchKeyword);
  const [draftFilters, setDraftFilters] = React.useState<Filters>(initialTableState.filters);
  const [appliedFilters, setAppliedFilters] = React.useState<Filters>(initialTableState.filters);
  const [isAllowStatusDropdownOpen, setIsAllowStatusDropdownOpen] = React.useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = React.useState(false);
  const [draftDateRange, setDraftDateRange] = React.useState<DateRange | undefined>(initialTableState.draftDateRange);
  const allowStatusDropdownRef = React.useRef<HTMLDivElement | null>(null);
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);

  const [sortState, setSortState] = React.useState<SortState>(initialTableState.sortState);
  const [page, setPage] = React.useState(initialTableState.page);

  const [summary, setSummary] = React.useState<HospitalEntrySummary | null>(null);

  const query = React.useMemo(
    () =>
      buildHospitalEntriesQuery({
        searchKeyword,
        appliedFilters,
        sortState,
        perPage: HOSPITAL_ENTRIES_PER_PAGE,
        page,
      }),
    [appliedFilters, page, searchKeyword, sortState],
  );

  const queryString = React.useMemo(() => buildHospitalEntriesQueryString(query), [query]);
  const activeSummaryKey = React.useMemo(() => resolveActiveSummaryKey(appliedFilters), [appliedFilters]);

  const buildReturnToPath = React.useCallback(() => {
    const rawQueryString = searchParams.toString();
    return rawQueryString ? `${pathname}?${rawQueryString}` : pathname;
  }, [pathname, searchParams]);

  const fetchHospitalEntryRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<HospitalEntryApiItem[]>("/hospital-entries", nextQuery, {
      signal,
      latestKey: "hospital-entries:list",
    });
    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "입점신청 목록 조회에 실패했습니다.");
    }

    const responseMeta = (response.meta as DataTableMeta | null) ?? null;

    return {
      rows: response.data.map(normalizeHospitalEntry),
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
    cacheNamespace: "hospital-entries",
    query,
    fetchRows: fetchHospitalEntryRows,
    errorMessage: "입점신청 목록 조회 중 오류가 발생했습니다.",
  });

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseHospitalEntriesTableState(params);
      setSearchInput(next.searchKeyword);
      setSearchKeyword(next.searchKeyword);
      setDraftFilters(next.filters);
      setAppliedFilters(next.filters);
      setDraftDateRange(next.draftDateRange);
      setSortState(next.sortState);
      setPage(next.page);
    },
  });

  const fetchSummary = React.useCallback(async () => {
    try {
      const response = await api.get<HospitalEntrySummaryApiResponse>("/hospital-entries/summary", undefined, {
        latestKey: "hospital-entries:summary",
      });

      if (!isApiSuccess(response)) {
        setSummary(null);
        return;
      }

      setSummary(normalizeHospitalEntrySummary(response.data));
    } catch (error) {
      if (isApiRequestCanceledError(error)) return;
      setSummary(null);
    }
  }, []);

  React.useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  React.useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      if (!allowStatusDropdownRef.current?.contains(event.target as Node)) {
        setIsAllowStatusDropdownOpen(false);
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

  const applyFilters = () => {
    if (!immediateFiltersValid) return;
    setPage(1);
    setSearchKeyword(searchInput.trim());
    setAppliedFilters({
      allowStatuses: [...draftFilters.allowStatuses],
      dateRange: draftFilters.dateRange,
      startDate: draftFilters.startDate,
      endDate: draftFilters.endDate,
    });
  };

  const resetFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setDraftDateRange(undefined);
    setSearchInput("");
    setSearchKeyword("");
    setIsAllowStatusDropdownOpen(false);
    setIsDatePickerOpen(false);
    setPage(1);
    setAppliedFilters(DEFAULT_FILTERS);
  };

  const applySummaryFilter = React.useCallback(
    (key: HospitalEntrySummaryCardKey) => {
      const nextFilters = activeSummaryKey === key ? DEFAULT_FILTERS : buildSummaryFilters(key);

      setDraftFilters(nextFilters);
      setAppliedFilters(nextFilters);
      setDraftDateRange(undefined);
      setSearchInput("");
      setSearchKeyword("");
      setIsAllowStatusDropdownOpen(false);
      setIsDatePickerOpen(false);
      setPage(1);
    },
    [activeSummaryKey],
  );

  const toggleAllowStatus = (value: string) => {
    setDraftFilters((prev) => {
      const exists = prev.allowStatuses.includes(value);
      return {
        ...prev,
        allowStatuses: exists ? prev.allowStatuses.filter((item) => item !== value) : [...prev.allowStatuses, value],
      };
    });
  };

  const toggleAllAllowStatus = () => {
    setDraftFilters((prev) => ({
      ...prev,
      allowStatuses:
        prev.allowStatuses.length === HOSPITAL_ENTRY_ALLOW_STATUS_OPTIONS.length
          ? []
          : HOSPITAL_ENTRY_ALLOW_STATUS_OPTIONS.map((option) => option.value),
    }));
  };

  const applyDateRange = (_key: DateFilterKey, nextRange?: DateRange) => {
    const mapped = mapDateRangeToFilter(nextRange);
    setDraftDateRange(nextRange);
    setDraftFilters((prev) => ({
      ...prev,
      dateRange: mapped.label,
      startDate: mapped.startDate,
      endDate: mapped.endDate,
    }));
  };

  const applyDatePreset = (key: DateFilterKey, preset: DatePresetKey) => {
    applyDateRange(key, buildPresetDateRange(preset));
  };

  const toggleSort = (field: SortField) => {
    setSortState((prev) => nextSortState(prev, field));
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <ListBoard>
        <HospitalEntriesSummaryCards summary={summary} activeKey={activeSummaryKey} onSelect={applySummaryFilter} />
        <HospitalEntriesFilterPanel
          draftFilters={draftFilters}
          draftDateRange={draftDateRange}
          isAllowStatusDropdownOpen={isAllowStatusDropdownOpen}
          isDatePickerOpen={isDatePickerOpen}
          allowStatusDropdownRef={allowStatusDropdownRef}
          datePickerRef={datePickerRef}
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          onToggleAllowStatusDropdown={() => setIsAllowStatusDropdownOpen((prev) => !prev)}
          onToggleDatePicker={() => setIsDatePickerOpen((prev) => !prev)}
          onToggleAllowStatus={toggleAllowStatus}
          onToggleAllAllowStatus={toggleAllAllowStatus}
          onApplyDateRange={applyDateRange}
          onApplyDatePreset={applyDatePreset}
          onApplyFilters={applyFilters}
          onResetFilters={resetFilters}
        />
        <HospitalEntriesDataTable
          rows={rows}
          meta={meta}
          loading={loading}
          refreshing={refreshing}
          error={error}
          sortState={sortState}
          onToggleSort={toggleSort}

          onGoPage={setPage}
          onRowClick={(row) => {
            const returnTo = buildReturnToPath();
            router.push(`/hospital-manage/hospital-entries/${row.id}?returnTo=${encodeURIComponent(returnTo)}`);
          }}
        />
      </ListBoard>
    </div>
  );
}
