"use client";

import { useImmediateListFilters, isValidFilterRange } from "@/hooks/common/useImmediateListFilters";

import { ListBoard } from "@/components/common/ListBoard";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import type { DateRange } from "react-day-picker";
import { isApiSuccess } from "@beaulab/types";
import { type CheckboxFilterOption, type DataTableMeta } from "@beaulab/ui-admin";

import { HospitalEvaluationsDataTable } from "@/components/hospital-evaluation/list/HospitalEvaluationsDataTable";
import { HospitalEvaluationsFilterPanel } from "@/components/hospital-evaluation/list/HospitalEvaluationsFilterPanel";
import { VisibilityConfirmModal } from "@/components/common/VisibilityActionButtons";
import { useListData } from "@/hooks/common/useListData";
import { api } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { fetchCategorySelectorItems } from "@/lib/common/category-selector";
import { applyVisibilityStatusToRows } from "@/lib/common/visibility-row";
import { STAFF_STATUS_PERMISSIONS } from "@/lib/common/status-permissions";
import {
  DEFAULT_HOSPITAL_EVALUATION_FILTERS,
  DEFAULT_HOSPITAL_EVALUATION_SORT,
  buildHospitalEvaluationPresetDateRange,
  buildHospitalEvaluationsQuery,
  buildHospitalEvaluationsQueryString,
  mapDateRangeToHospitalEvaluationFilter,
  nextHospitalEvaluationSortState,
  normalizeHospitalEvaluation,
  normalizeMetricBound,
  parseHospitalEvaluationsTableState,
  type HospitalEvaluationApiItem,
  type HospitalEvaluationDatePresetKey,
  type HospitalEvaluationFilters,
  type HospitalEvaluationRow,
  type HospitalEvaluationSortField,
  type HospitalEvaluationSortState,
} from "@/lib/hospital-evaluation/list";

type HospitalEvaluationVisibilityUpdateResponse = {
  updated_count: number;
  status: string;
  ids: number[];
};

type HospitalEvaluationVisibilityUpdatePayload = {
  ids: number[];
  status: "ACTIVE" | "INACTIVE";
  hidden_reason?: string;
};

type PendingVisibilityChange = {
  source: "bulk" | "row";
  ids: number[];
  status: "ACTIVE" | "INACTIVE";
  hiddenReason?: string;
} | null;

export function HospitalEvaluationsTableClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const canUpdateStatus = hasPermission(getSession()?.auth, STAFF_STATUS_PERMISSIONS.hospitalEvaluation);
  const [initialTableState] = React.useState(() =>
    parseHospitalEvaluationsTableState(new URLSearchParams(searchParams.toString())),
  );

  const [searchInput, setSearchInput] = React.useState(initialTableState.searchKeyword);
  const [searchKeyword, setSearchKeyword] = React.useState(initialTableState.searchKeyword);
  const [isReviewTypeDropdownOpen, setIsReviewTypeDropdownOpen] = React.useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = React.useState(false);
  const [draftDateRange, setDraftDateRange] = React.useState<DateRange | undefined>(initialTableState.draftDateRange);
  const [draftFilters, setDraftFilters] = React.useState<HospitalEvaluationFilters>(initialTableState.filters);
  const [appliedFilters, setAppliedFilters] = React.useState<HospitalEvaluationFilters>(initialTableState.filters);
  const [sortState, setSortState] = React.useState<HospitalEvaluationSortState>(initialTableState.sortState);
  const [page, setPage] = React.useState(initialTableState.page);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [bulkUpdating, setBulkUpdating] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(() => new Set());
  const [rowVisibilityUpdatingIds, setRowVisibilityUpdatingIds] = React.useState<Set<number>>(() => new Set());
  const [pendingVisibilityChange, setPendingVisibilityChange] = React.useState<PendingVisibilityChange>(null);
  const [reviewTypeOptions, setReviewTypeOptions] = React.useState<CheckboxFilterOption[]>([]);
  const reviewTypeDropdownRef = React.useRef<HTMLDivElement | null>(null);
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);

  const query = React.useMemo(
    () =>
      buildHospitalEvaluationsQuery({
        searchKeyword,
        appliedFilters,
        sortState,
        page,
      }),
    [appliedFilters, page, searchKeyword, sortState],
  );

  const queryString = React.useMemo(() => buildHospitalEvaluationsQueryString(query), [query]);

  const fetchEvaluationRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<HospitalEvaluationApiItem[]>("/hospital-evaluations", nextQuery, {
      signal,
      latestKey: "hospital-evaluations:list",
    });

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "평가 목록 조회에 실패했습니다.");
    }

    return {
      rows: response.data.map(normalizeHospitalEvaluation),
      meta: (response.meta as DataTableMeta | null) ?? null,
    };
  }, []);

  const { rows, setRows, meta, error, loading, refreshing } = useListData({
    cacheNamespace: "hospital-evaluations",
    query,
    fetchRows: fetchEvaluationRows,
    errorMessage: "평가 목록 조회 중 오류가 발생했습니다.",
  });

  React.useEffect(() => {
    let cancelled = false;

    async function fetchReviewTypeOptions() {
      try {
        const items = await fetchCategorySelectorItems({
          domain: "HOSPITAL_EVALUATION",
          perPage: 10,
        });

        if (cancelled) return;

        setReviewTypeOptions(
          items.map((item) => ({
            value: String(item.id),
            label: item.name,
          })),
        );
      } catch {
        if (!cancelled) {
          setReviewTypeOptions([]);
        }
      }
    }

    void fetchReviewTypeOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseHospitalEvaluationsTableState(params);
      setSearchInput(next.searchKeyword);
      setSearchKeyword(next.searchKeyword);
      setDraftDateRange(next.draftDateRange);
      setDraftFilters(next.filters);
      setAppliedFilters(next.filters);
      setSortState(next.sortState);
      setPage(next.page);
      setSelectedIds(new Set());
    },
  });

  React.useEffect(() => {
    setSelectedIds((prev) => {
      const selectableIds = new Set(rows.filter((row) => !row.visibilityChangeLocked).map((row) => row.id));
      const next = new Set(Array.from(prev).filter((id) => selectableIds.has(id)));

      return next.size === prev.size ? prev : next;
    });
  }, [rows]);

  React.useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;

      if (!reviewTypeDropdownRef.current?.contains(target)) {
        setIsReviewTypeDropdownOpen(false);
      }

      if (!datePickerRef.current?.contains(target)) {
        setIsDatePickerOpen(false);
      }
    };

    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const immediateFiltersValid =
    isValidFilterRange(draftFilters.costMin, draftFilters.costMax) &&
    isValidFilterRange(draftFilters.viewCountMin, draftFilters.viewCountMax);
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
    setSelectedIds(new Set());
  }, [draftFilters, searchInput, immediateFiltersValid]);

  const resetFilters = React.useCallback(() => {
    setSearchInput("");
    setSearchKeyword("");
    setDraftDateRange(undefined);
    setDraftFilters(DEFAULT_HOSPITAL_EVALUATION_FILTERS);
    setAppliedFilters(DEFAULT_HOSPITAL_EVALUATION_FILTERS);
    setSortState(DEFAULT_HOSPITAL_EVALUATION_SORT);
    setIsReviewTypeDropdownOpen(false);
    setIsDatePickerOpen(false);
    setPage(1);
    setSelectedIds(new Set());
  }, []);

  const applyDateRange = React.useCallback((nextRange?: DateRange) => {
    const mapped = mapDateRangeToHospitalEvaluationFilter(nextRange);

    setDraftDateRange(nextRange);
    setDraftFilters((prev) => ({
      ...prev,
      dateRange: mapped.label,
      startDate: mapped.startDate,
      endDate: mapped.endDate,
    }));
  }, []);

  const applyDatePreset = React.useCallback(
    (preset: HospitalEvaluationDatePresetKey) => {
      applyDateRange(buildHospitalEvaluationPresetDateRange(preset));
    },
    [applyDateRange],
  );

  const toggleReviewType = React.useCallback((value: string) => {
    setDraftFilters((prev) => {
      const selected = new Set(prev.categoryIds);
      if (selected.has(value)) selected.delete(value);
      else selected.add(value);

      return { ...prev, categoryIds: Array.from(selected) };
    });
  }, []);

  const toggleAllReviewTypes = React.useCallback(() => {
    setDraftFilters((prev) => {
      const allValues = reviewTypeOptions.map((option) => option.value);
      const isAllSelected = allValues.length > 0 && allValues.every((value) => prev.categoryIds.includes(value));

      return { ...prev, categoryIds: isAllSelected ? [] : allValues };
    });
  }, [reviewTypeOptions]);

  const toggleSort = React.useCallback((field: HospitalEvaluationSortField) => {
    setSortState((prev) => nextHospitalEvaluationSortState(prev, field));
    setPage(1);
    setSelectedIds(new Set());
  }, []);

  const toggleRow = React.useCallback((row: HospitalEvaluationRow, checked: boolean) => {
    if (row.visibilityChangeLocked) return;

    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(row.id);
      else next.delete(row.id);
      return next;
    });
  }, []);

  const toggleAllRows = React.useCallback(
    (checked: boolean) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        const selectableIds = rows.filter((row) => !row.visibilityChangeLocked).map((row) => row.id);

        if (checked) {
          selectableIds.forEach((id) => next.add(id));
        } else {
          selectableIds.forEach((id) => next.delete(id));
        }

        return next;
      });
    },
    [rows],
  );

  const requestBulkVisibilityChange = React.useCallback(
    (status: "ACTIVE" | "INACTIVE") => {
      if (selectedIds.size === 0) return;

      const currentRowsById = new Map(rows.map((row) => [row.id, row]));
      const ids = Array.from(selectedIds).filter((id) => !currentRowsById.get(id)?.visibilityChangeLocked);
      if (ids.length === 0) return;

      setActionError(null);
      setPendingVisibilityChange({
        source: "bulk",
        ids,
        status,
        hiddenReason: "",
      });
    },
    [rows, selectedIds],
  );

  const requestRowVisibilityChange = React.useCallback((row: HospitalEvaluationRow, status: "ACTIVE" | "INACTIVE") => {
    if (row.visibilityChangeLocked || row.status === status) return;

    setActionError(null);
    setPendingVisibilityChange({
      source: "row",
      ids: [row.id],
      status,
      hiddenReason: "",
    });
  }, []);

  const closeVisibilityConfirmModal = React.useCallback(() => {
    if (bulkUpdating || rowVisibilityUpdatingIds.size > 0) return;
    setPendingVisibilityChange(null);
  }, [bulkUpdating, rowVisibilityUpdatingIds.size]);

  const updatePendingHiddenReason = React.useCallback((value: string) => {
    setPendingVisibilityChange((prev) => (prev ? { ...prev, hiddenReason: value } : prev));
  }, []);

  const confirmVisibilityChange = React.useCallback(async () => {
    if (!pendingVisibilityChange) return;

    const { source, ids, status, hiddenReason } = pendingVisibilityChange;
    const payload: HospitalEvaluationVisibilityUpdatePayload = {
      ids,
      status,
      ...(status === "INACTIVE" && hiddenReason?.trim() ? { hidden_reason: hiddenReason.trim() } : {}),
    };

    if (source === "bulk") {
      setBulkUpdating(true);
    } else {
      setRowVisibilityUpdatingIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.add(id));
        return next;
      });
    }

    setActionError(null);

    try {
      const response = await api.patch<HospitalEvaluationVisibilityUpdateResponse>(
        "/hospital-evaluations/status",
        payload,
      );

      if (!isApiSuccess(response)) {
        setActionError(response.error.message || "평가 노출 상태 변경에 실패했습니다.");
        return;
      }

      setPendingVisibilityChange(null);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });
      setRows((prev) => applyVisibilityStatusToRows(prev, ids, status, appliedFilters.visibilityStatus));
    } catch {
      setActionError("평가 노출 상태 변경 중 오류가 발생했습니다.");
    } finally {
      if (source === "bulk") {
        setBulkUpdating(false);
      } else {
        setRowVisibilityUpdatingIds((prev) => {
          const next = new Set(prev);
          ids.forEach((id) => next.delete(id));
          return next;
        });
      }
    }
  }, [appliedFilters.visibilityStatus, pendingVisibilityChange, setRows]);

  const openEvaluationDetail = React.useCallback(
    (row: HospitalEvaluationRow) => {
      const returnTo = queryString ? `${pathname}?${queryString}` : pathname;
      router.push(`${pathname}/${row.id}?returnTo=${encodeURIComponent(returnTo)}`);
    },
    [pathname, queryString, router],
  );

  const pendingVisibilityLabel = pendingVisibilityChange?.status === "ACTIVE" ? "노출" : "미노출";
  const pendingVisibilityMessage =
    pendingVisibilityChange?.source === "row" ? (
      `해당 평가를 ${pendingVisibilityLabel} 하시겠습니까?`
    ) : (
      <>
        총 <span className="text-error-500">{pendingVisibilityChange?.ids.length ?? 0}</span>건을{" "}
        {pendingVisibilityLabel}로 변경하시겠습니까?
      </>
    );
  const pendingVisibilityUpdating = pendingVisibilityChange
    ? pendingVisibilityChange.source === "bulk"
      ? bulkUpdating
      : pendingVisibilityChange.ids.some((id) => rowVisibilityUpdatingIds.has(id))
    : false;

  return (
    <div className="space-y-4">
      <ListBoard>
        <HospitalEvaluationsFilterPanel
          searchInput={searchInput}
          draftFilters={draftFilters}
          reviewTypeOptions={reviewTypeOptions}
          draftDateRange={draftDateRange}
          isReviewTypeDropdownOpen={isReviewTypeDropdownOpen}
          isDatePickerOpen={isDatePickerOpen}
          reviewTypeDropdownRef={reviewTypeDropdownRef}
          datePickerRef={datePickerRef}
          onSearchChange={setSearchInput}
          onToggleReviewTypeDropdown={() => {
            setIsReviewTypeDropdownOpen((value) => !value);
          }}
          onToggleDatePicker={() => {
            setIsDatePickerOpen((value) => !value);
          }}
          onVisibilityChange={(value) => setDraftFilters((prev) => ({ ...prev, visibilityStatus: value }))}
          onReportStatusChange={(value) => setDraftFilters((prev) => ({ ...prev, reportStatus: value }))}
          onRatingChange={(value) => setDraftFilters((prev) => ({ ...prev, rating: value }))}
          onToggleReviewType={toggleReviewType}
          onToggleAllReviewType={toggleAllReviewTypes}
          onCostMinChange={(value) => setDraftFilters((prev) => ({ ...prev, costMin: normalizeMetricBound(value) }))}
          onCostMaxChange={(value) => setDraftFilters((prev) => ({ ...prev, costMax: normalizeMetricBound(value) }))}
          onViewCountMinChange={(value) =>
            setDraftFilters((prev) => ({ ...prev, viewCountMin: normalizeMetricBound(value) }))
          }
          onViewCountMaxChange={(value) =>
            setDraftFilters((prev) => ({ ...prev, viewCountMax: normalizeMetricBound(value) }))
          }
          onApplyDateRange={applyDateRange}
          onApplyDatePreset={applyDatePreset}
          onApplyFilters={applyFilters}
          onResetFilters={resetFilters}
        />

        {actionError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {actionError}
          </div>
        ) : null}

        <HospitalEvaluationsDataTable
          rows={rows}
          meta={meta}
          loading={loading}
          refreshing={refreshing}
          error={error}
          sortState={sortState}
          selectedIds={selectedIds}
          visibilityUpdatingIds={rowVisibilityUpdatingIds}
          bulkUpdating={bulkUpdating}
          canUpdateStatus={canUpdateStatus}
          onToggleSort={toggleSort}

          onGoPage={setPage}
          onToggleRow={toggleRow}
          onToggleAllRows={toggleAllRows}
          onBulkVisibilityChange={requestBulkVisibilityChange}
          onRowVisibilityChange={requestRowVisibilityChange}
          onOpenDetail={openEvaluationDetail}
        />
      </ListBoard>

      {canUpdateStatus ? (
        <VisibilityConfirmModal
          isOpen={Boolean(pendingVisibilityChange)}
          status={pendingVisibilityChange?.status}
          message={pendingVisibilityMessage}
          hiddenReasonValue={pendingVisibilityChange?.hiddenReason ?? ""}
          updating={pendingVisibilityUpdating}
          reasonInputId="hospital-evaluation-hidden-reason"
          onHiddenReasonChange={updatePendingHiddenReason}
          onClose={closeVisibilityConfirmModal}
          onConfirm={() => void confirmVisibilityChange()}
        />
      ) : null}
    </div>
  );
}
