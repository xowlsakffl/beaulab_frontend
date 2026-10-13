"use client";
import { useListFilterDraft } from "@/hooks/common/useListFilterDraft";
import { isValidFilterRange } from "@/hooks/common/useImmediateListFilters";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import { DateRangeFilterDropdown, InputField, SingleCheckboxFilterDropdown } from "@beaulab/ui-admin";
import type { DateRange } from "react-day-picker";
import {
  buildFilterDateState,
  buildPresetDateRange,
  mapDateRange,
  STANDARD_DATE_PRESET_OPTIONS,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import { parseFilters, type Filters } from "@/lib/remote-consultation/types";

export function ConsultationFilters({
  initial,
  onApply,
  onReset,
}: {
  initial: Filters;
  onApply: (filters: Filters) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useListFilterDraft(initial);
  const validationError =
    draft.start_date && draft.end_date && draft.start_date > draft.end_date
      ? "종료일은 시작일 이후로 선택해 주세요."
      : !isValidFilterRange(draft.birth_year_from, draft.birth_year_to)
        ? "출생연도 범위를 확인해 주세요."
        : null;
  const [error, setError] = React.useState<string | null>(null);
  const [dateOpen, setDateOpen] = React.useState(false);
  const dateRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (!dateOpen) return;
    const closeOutside = (event: MouseEvent) => {
      if (!dateRef.current?.contains(event.target as Node)) setDateOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDateOpen(false);
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [dateOpen]);
  const date = buildFilterDateState(draft.start_date, draft.end_date);
  const changeFilters = (next: Filters) => {
    setDraft(next);
    setError(null);
    if (
      !(next.start_date && next.end_date && next.start_date > next.end_date) &&
      isValidFilterRange(next.birth_year_from, next.birth_year_to)
    ) {
      onApply({ ...next, q: initial.q });
    }
  };
  const change = (key: keyof Filters, value: string) => {
    if (key === "q") setDraft((current) => ({ ...current, q: value }));
    else changeFilters({ ...draft, [key]: value });
  };
  const setRange = (range?: DateRange) => {
    const next = mapDateRange(range);
    changeFilters({ ...draft, start_date: next.startDate, end_date: next.endDate });
  };

  return (
    <ListFilterPanel>
      <form
        className="staff-list-filter-layout staff-list-filter-layout-applications"
        onSubmit={(event) => {
          event.preventDefault();
          if (validationError) return;
          if (draft.start_date && draft.end_date && draft.start_date > draft.end_date) {
            setError("종료일은 시작일 이후로 선택해 주세요.");
            return;
          }
          if (
            draft.birth_year_from &&
            draft.birth_year_to &&
            Number(draft.birth_year_from) > Number(draft.birth_year_to)
          ) {
            setError("출생연도 범위를 확인해 주세요.");
            return;
          }
          setError(null);
          setDateOpen(false);
          onApply(draft);
        }}
      >
        <div
          role="group"
          aria-label="목록 필터"
          className="staff-list-filter-fields staff-list-filter-fields-applications"
        >
          <div className="staff-filter-row">
            <span className="staff-filter-inline-label">신청일</span>
            <div className="min-w-0 flex-1">
              <DateRangeFilterDropdown
                label="신청일"
                containerRef={dateRef}
                hideLabel
                value={date.label}
                selected={date.range}
                isOpen={dateOpen}
                presetOptions={STANDARD_DATE_PRESET_OPTIONS}
                onToggleOpen={() => setDateOpen((open) => !open)}
                onSelect={setRange}
                onPresetSelect={(key) => {
                  setRange(buildPresetDateRange(key as StandardDatePresetKey));
                  setDateOpen(false);
                }}
                onReset={() => {
                  setRange(undefined);
                  setDateOpen(false);
                }}
                onConfirm={() => setDateOpen(false)}
              />
            </div>
          </div>
          <div className="staff-filter-row">
            <span className="staff-filter-inline-label">성별</span>
            <div className="min-w-0 flex-1">
              <SingleCheckboxFilterDropdown
                label="성별"
                hideLabel
                value={draft.gender}
                options={[
                  { value: "MALE", label: "남자" },
                  { value: "FEMALE", label: "여자" },
                ]}
                onChange={(value) => change("gender", value)}
              />
            </div>
          </div>
          <div className="staff-filter-row">
            <span className="staff-filter-inline-label">승인상태</span>
            <div className="min-w-0 flex-1">
              <SingleCheckboxFilterDropdown
                label="승인상태"
                hideLabel
                value={draft.approval_status}
                options={[
                  { value: "PENDING", label: "신청" },
                  { value: "REVIEWING", label: "검수" },
                  { value: "APPROVED", label: "승인" },
                  { value: "REJECTED", label: "반려" },
                ]}
                onChange={(value) => change("approval_status", value)}
              />
            </div>
          </div>
          <div className="staff-filter-row" role="group" aria-label="출생연도">
            <span className="staff-filter-inline-label">출생연도</span>
            <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
              <InputField
                type="number"
                aria-label="출생연도 시작"
                placeholder="1990"
                min="1900"
                max={new Date().getFullYear()}
                value={draft.birth_year_from}
                onChange={(e) => change("birth_year_from", e.target.value)}
                className=""
              />
              <span className="text-sm text-gray-400">~</span>
              <InputField
                type="number"
                aria-label="출생연도 종료"
                placeholder="2000"
                min="1900"
                max={new Date().getFullYear()}
                value={draft.birth_year_to}
                onChange={(e) => change("birth_year_to", e.target.value)}
                className=""
              />
            </div>
          </div>

          <div className="staff-list-filter-error" role="alert">
            {validationError || error ? (
              <p role="alert" className="text-xs text-error-500">
                {validationError ?? error}
              </p>
            ) : null}
          </div>
        </div>
        <div className="staff-list-filter-search">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label htmlFor="consultation-search" className="sr-only">
              검색
            </label>
            <div className="min-w-0 flex-1">
              <ListSearchInput
                id="consultation-search"
                placeholder="신청 ID, 이름, 전화번호를 입력해 주세요"
                value={draft.q}
                maxLength={100}
                onChange={(e) => change("q", e.target.value)}
              />
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2">
            <ListSearchButton type="submit" variant="brand" size="filter" />
            <ListResetButton
              type="button"
              variant="brandOutline"
              size="filter"
              onClick={() => {
                setDraft(parseFilters(new URLSearchParams()));
                setError(null);
                setDateOpen(false);
                onReset();
              }}
            />
          </div>
        </div>
      </form>
    </ListFilterPanel>
  );
}
