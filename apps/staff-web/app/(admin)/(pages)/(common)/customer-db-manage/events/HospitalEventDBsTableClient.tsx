"use client";

import { useImmediateListFilters, isValidFilterRange } from "@/hooks/common/useImmediateListFilters";

import { ListBoard } from "@/components/common/ListBoard";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";

import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { isApiSuccess } from "@beaulab/types";
import { X, type DataTableMeta } from "@beaulab/ui-admin";

import { HospitalEventDBsDataTable } from "@/components/hospital-event-db/list/HospitalEventDBsDataTable";
import { HospitalEventDBsFilterPanel } from "@/components/hospital-event-db/list/HospitalEventDBsFilterPanel";
import { useListData } from "@/hooks/common/useListData";
import { api } from "@/lib/common/api";
import {
  DEFAULT_HOSPITAL_EVENT_DB_FILTERS,
  buildHospitalEventDBPresetDateRange,
  buildHospitalEventDBsQuery,
  buildHospitalEventDBsQueryString,
  mapDateRangeToHospitalEventDBFilter,
  nextHospitalEventDBSortState,
  normalizeHospitalEventDB,
  normalizeNumberBound,
  normalizeRangeDate,
  parseHospitalEventDBsTableState,
  type HospitalEventDBAmountMetric,
  type HospitalEventDBApiItem,
  type HospitalEventDBDatePresetKey,
  type HospitalEventDBFilters,
  type HospitalEventDBSortField,
  type HospitalEventDBSortState,
} from "@/lib/hospital-event-db/list";

export default function HospitalEventDBsTableClient() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);
  const [initialTableState] = React.useState(() =>
    parseHospitalEventDBsTableState(new URLSearchParams(searchParams.toString())),
  );

  const [searchInput, setSearchInput] = React.useState(initialTableState.searchKeyword);
  const [searchKeyword, setSearchKeyword] = React.useState(initialTableState.searchKeyword);
  const [draftDateRange, setDraftDateRange] = React.useState<DateRange | undefined>(initialTableState.draftDateRange);
  const [draftFilters, setDraftFilters] = React.useState<HospitalEventDBFilters>(initialTableState.filters);
  const [appliedFilters, setAppliedFilters] = React.useState<HospitalEventDBFilters>(initialTableState.filters);
  const [sortState, setSortState] = React.useState<HospitalEventDBSortState>(initialTableState.sortState);
  const [page, setPage] = React.useState(initialTableState.page);
  const [isDatePickerOpen, setIsDatePickerOpen] = React.useState(false);

  const query = React.useMemo(
    () =>
      buildHospitalEventDBsQuery({
        searchKeyword,
        appliedFilters,
        sortState,
        page,
      }),
    [appliedFilters, page, searchKeyword, sortState],
  );

  const queryString = React.useMemo(() => buildHospitalEventDBsQueryString(query), [query]);

  const fetchEventDBRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<HospitalEventDBApiItem[]>("/hospital-event-dbs", nextQuery, {
      signal,
      latestKey: "hospital-event-dbs:list",
    });

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "이벤트 DB 목록 조회에 실패했습니다.");
    }

    return {
      rows: response.data.map(normalizeHospitalEventDB),
      meta: (response.meta as DataTableMeta | null) ?? null,
    };
  }, []);

  const { rows, meta, error, loading, refreshing } = useListData({
    cacheNamespace: "hospital-event-dbs",
    query,
    fetchRows: fetchEventDBRows,
    errorMessage: "이벤트 DB 목록 조회 중 오류가 발생했습니다.",
  });

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseHospitalEventDBsTableState(params);
      setSearchInput(next.searchKeyword);
      setSearchKeyword(next.searchKeyword);
      setDraftDateRange(next.draftDateRange);
      setDraftFilters(next.filters);
      setAppliedFilters(next.filters);
      setSortState(next.sortState);
      setPage(next.page);
    },
  });

  React.useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      if (!datePickerRef.current?.contains(event.target as Node)) {
        setIsDatePickerOpen(false);
      }
    };

    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const applyDateRange = (nextRange?: DateRange) => {
    const normalizedRange =
      nextRange?.from || nextRange?.to
        ? {
            from: nextRange?.from ? normalizeRangeDate(nextRange.from) : undefined,
            to: nextRange?.to ? normalizeRangeDate(nextRange.to) : undefined,
          }
        : undefined;
    const mapped = mapDateRangeToHospitalEventDBFilter(normalizedRange);

    setDraftDateRange(normalizedRange);
    setDraftFilters((prev) => ({
      ...prev,
      dateRange: mapped.label,
      startDate: mapped.startDate,
      endDate: mapped.endDate,
    }));
  };

  const applyDatePreset = (preset: HospitalEventDBDatePresetKey) => {
    applyDateRange(buildHospitalEventDBPresetDateRange(preset));
    setIsDatePickerOpen(false);
  };

  const immediateFiltersValid = isValidFilterRange(draftFilters.amountMin, draftFilters.amountMax);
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
      ...draftFilters,
      amountMin: normalizeNumberBound(draftFilters.amountMin),
      amountMax: normalizeNumberBound(draftFilters.amountMax),
    });
  };

  const resetFilters = () => {
    setDraftFilters(DEFAULT_HOSPITAL_EVENT_DB_FILTERS);
    setAppliedFilters(DEFAULT_HOSPITAL_EVENT_DB_FILTERS);
    setDraftDateRange(undefined);
    setSearchInput("");
    setSearchKeyword("");
    setPage(1);
    setIsDatePickerOpen(false);
  };

  const toggleSort = React.useCallback((field: HospitalEventDBSortField) => {
    setPage(1);
    setSortState((prev) => nextHospitalEventDBSortState(prev, field));
  }, []);

  return (
    <div className="min-w-0 space-y-4">
      <ListBoard>
        <HospitalEventDBsFilterPanel
          searchInput={searchInput}
          draftFilters={draftFilters}
          draftDateRange={draftDateRange}
          isDatePickerOpen={isDatePickerOpen}
          datePickerRef={datePickerRef}
          onSearchChange={setSearchInput}
          onToggleDatePicker={() => setIsDatePickerOpen((prev) => !prev)}
          onApplyDateRange={applyDateRange}
          onApplyDatePreset={applyDatePreset}
          onContactMethodChange={(value) => setDraftFilters((prev) => ({ ...prev, contactMethod: value }))}
          onPreferredTimeChange={(value) => setDraftFilters((prev) => ({ ...prev, preferredTime: value }))}
          onAmountMetricChange={(value: HospitalEventDBAmountMetric) =>
            setDraftFilters((prev) => ({ ...prev, amountMetric: value }))
          }
          onAmountMinChange={(value) => setDraftFilters((prev) => ({ ...prev, amountMin: value }))}
          onAmountMaxChange={(value) => setDraftFilters((prev) => ({ ...prev, amountMax: value }))}
          onStatusChange={(value) => setDraftFilters((prev) => ({ ...prev, status: value }))}
          onAllowStatusChange={(value) => setDraftFilters((prev) => ({ ...prev, allowStatus: value }))}
          onApplyFilters={applyFilters}
          onResetFilters={resetFilters}
        />

        {appliedFilters.hospitalEventDBId && (
          <div className="flex items-center gap-2 text-theme-sm text-gray-600">
            <span>EDID {appliedFilters.hospitalEventDBId}</span>
            <button
              type="button"
              aria-label="이벤트 DB ID 필터 해제"
              title="이벤트 DB ID 필터 해제"
              className="inline-flex size-6 items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-brand-500"
              onClick={() => {
                setPage(1);
                setDraftFilters((prev) => ({ ...prev, hospitalEventDBId: "" }));
                setAppliedFilters((prev) => ({ ...prev, hospitalEventDBId: "" }));
              }}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <HospitalEventDBsDataTable
          rows={rows}
          meta={meta}
          loading={loading}
          refreshing={refreshing}
          error={error}
          sortState={sortState}
          onToggleSort={toggleSort}

          onGoPage={setPage}
        />
      </ListBoard>
    </div>
  );
}
