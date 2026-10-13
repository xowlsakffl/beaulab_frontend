"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import type { DateRange } from "react-day-picker";
import {
  CheckboxFilterDropdown,
  DateRangeFilterDropdown,
  InputField,
  SingleCheckboxFilterDropdown,
  type CheckboxFilterOption,
} from "@beaulab/ui-admin";

import {
  HOSPITAL_EVALUATION_DATE_PRESET_OPTIONS,
  HOSPITAL_EVALUATION_RATING_OPTIONS,
  HOSPITAL_EVALUATION_REPORT_STATUS_OPTIONS,
  HOSPITAL_EVALUATION_VISIBILITY_OPTIONS,
  type HospitalEvaluationDatePresetKey,
  type HospitalEvaluationFilters,
} from "@/lib/hospital-evaluation/list";

type HospitalEvaluationsFilterPanelProps = {
  searchInput: string;
  draftFilters: HospitalEvaluationFilters;
  reviewTypeOptions: CheckboxFilterOption[];
  draftDateRange?: DateRange;
  isReviewTypeDropdownOpen: boolean;
  isDatePickerOpen: boolean;
  reviewTypeDropdownRef: React.RefObject<HTMLDivElement | null>;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onToggleReviewTypeDropdown: () => void;
  onToggleDatePicker: () => void;
  onVisibilityChange: (value: string) => void;
  onReportStatusChange: (value: string) => void;
  onRatingChange: (value: string) => void;
  onToggleReviewType: (value: string) => void;
  onToggleAllReviewType: () => void;
  onCostMinChange: (value: string) => void;
  onCostMaxChange: (value: string) => void;
  onViewCountMinChange: (value: string) => void;
  onViewCountMaxChange: (value: string) => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: HospitalEvaluationDatePresetKey) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function HospitalEvaluationsFilterPanel({
  searchInput,
  draftFilters,
  reviewTypeOptions,
  draftDateRange,
  isReviewTypeDropdownOpen,
  isDatePickerOpen,
  reviewTypeDropdownRef,
  datePickerRef,
  onSearchChange,
  onToggleReviewTypeDropdown,
  onToggleDatePicker,
  onVisibilityChange,
  onReportStatusChange,
  onRatingChange,
  onToggleReviewType,
  onToggleAllReviewType,
  onCostMinChange,
  onCostMaxChange,
  onViewCountMinChange,
  onViewCountMaxChange,
  onApplyDateRange,
  onApplyDatePreset,
  onApplyFilters,
  onResetFilters,
}: HospitalEvaluationsFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";
  const isCostRangeInvalid =
    draftFilters.costMin !== "" &&
    draftFilters.costMax !== "" &&
    Number(draftFilters.costMax) < Number(draftFilters.costMin);
  const isViewCountRangeInvalid =
    draftFilters.viewCountMin !== "" &&
    draftFilters.viewCountMax !== "" &&
    Number(draftFilters.viewCountMax) < Number(draftFilters.viewCountMin);
  const isRangeInvalid = isCostRangeInvalid || isViewCountRangeInvalid;

  const handleEnterToSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (isRangeInvalid) return;
      onApplyFilters();
    }
  };

  return (
    <ListFilterPanel>
      <div className="space-y-3">
        <div className="staff-list-filter-layout staff-list-filter-layout-content">
          <div
            role="group"
            aria-label="목록 필터"
            className="staff-list-filter-fields staff-list-filter-fields-evaluations"
          >
            <div className="staff-content-filter-period staff-filter-row">
              <span className={inlineLabelClass}>작성일</span>
              <DateRangeFilterDropdown
                label="작성일"
                hideLabel
                containerRef={datePickerRef}
                value={draftFilters.dateRange}
                selected={draftDateRange}
                isOpen={isDatePickerOpen}
                presetOptions={HOSPITAL_EVALUATION_DATE_PRESET_OPTIONS}
                onToggleOpen={onToggleDatePicker}
                onSelect={onApplyDateRange}
                onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as HospitalEvaluationDatePresetKey)}
                onReset={() => {
                  onApplyDateRange(undefined);
                  onToggleDatePicker();
                }}
                onConfirm={onToggleDatePicker}
              />
            </div>
            <div className="staff-content-filter-category staff-filter-row">
              <span className={inlineLabelClass}>공개여부</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="공개여부"
                  hideLabel
                  value={draftFilters.visibilityStatus}
                  options={HOSPITAL_EVALUATION_VISIBILITY_OPTIONS}
                  onChange={onVisibilityChange}
                />
              </div>
            </div>
            <div className="staff-content-filter-visibility staff-filter-row">
              <span className={inlineLabelClass}>평점</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="평점"
                  hideLabel
                  value={draftFilters.rating}
                  options={HOSPITAL_EVALUATION_RATING_OPTIONS}
                  onChange={onRatingChange}
                />
              </div>
            </div>
            <div className="staff-content-filter-metric staff-filter-row">
              <span className={inlineLabelClass}>시/수술비용</span>
              <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                <InputField
                  type="number"
                  min="0"
                  value={draftFilters.costMin}
                  onChange={(event) => onCostMinChange(event.target.value)}
                  onKeyDown={handleEnterToSearch}
                  placeholder="0"
                  className="bg-white"
                  error={isCostRangeInvalid}
                />
                <span className="text-sm text-gray-400">~</span>
                <InputField
                  type="number"
                  min="0"
                  value={draftFilters.costMax}
                  onChange={(event) => onCostMaxChange(event.target.value)}
                  onKeyDown={handleEnterToSearch}
                  placeholder="500"
                  className="bg-white"
                  error={isCostRangeInvalid}
                />
              </div>
            </div>
            <div className="staff-content-filter-secondary staff-filter-row">
              <span className={inlineLabelClass}>조회수</span>
              <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                <InputField
                  type="number"
                  min="0"
                  value={draftFilters.viewCountMin}
                  onChange={(event) => onViewCountMinChange(event.target.value)}
                  onKeyDown={handleEnterToSearch}
                  placeholder="0"
                  className="bg-white"
                  error={isViewCountRangeInvalid}
                />
                <span className="text-sm text-gray-400">~</span>
                <InputField
                  type="number"
                  min="0"
                  value={draftFilters.viewCountMax}
                  onChange={(event) => onViewCountMaxChange(event.target.value)}
                  onKeyDown={handleEnterToSearch}
                  placeholder="1000"
                  className="bg-white"
                  error={isViewCountRangeInvalid}
                />
              </div>
            </div>
            <div className="staff-content-filter-status staff-filter-row">
              <span className={inlineLabelClass}>상태</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="상태"
                  hideLabel
                  value={draftFilters.reportStatus}
                  options={HOSPITAL_EVALUATION_REPORT_STATUS_OPTIONS}
                  onChange={onReportStatusChange}
                />
              </div>
            </div>
            <div className="staff-content-filter-type staff-filter-row">
              <span className={inlineLabelClass}>후기유형</span>
              <CheckboxFilterDropdown
                label="후기유형"
                hideLabel
                containerRef={reviewTypeDropdownRef}
                selectedValues={draftFilters.categoryIds}
                options={reviewTypeOptions}
                isOpen={isReviewTypeDropdownOpen}
                onToggleOpen={onToggleReviewTypeDropdown}
                onToggleValue={onToggleReviewType}
                onToggleAll={onToggleAllReviewType}
                emptyLabel="전체"
                selectionDisplay="count"
              />
            </div>

            <div className="staff-list-filter-error" role="alert">
              {isRangeInvalid ? <p className="text-xs text-error-500">최대값은 최소값 이상이어야 합니다.</p> : null}
            </div>
          </div>
          <div className="staff-list-filter-search">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="sr-only">검색</span>
              <div className="min-w-0 flex-1">
                <ListSearchInput
                  value={searchInput}
                  onChange={(event) => onSearchChange(event.target.value)}
                  onKeyDown={handleEnterToSearch}
                  placeholder="평가ID, 병의원명, 전화번호 검색"
                  className="bg-white"
                />
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <ListSearchButton
                type="button"
                variant="brand"
                onClick={onApplyFilters}
                size="filter"
                className="shrink-0"
                disabled={isRangeInvalid}
              />
              <ListResetButton
                type="button"
                variant="brandOutline"
                size="filter"
                onClick={onResetFilters}
                className="shrink-0"
              />
            </div>
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
