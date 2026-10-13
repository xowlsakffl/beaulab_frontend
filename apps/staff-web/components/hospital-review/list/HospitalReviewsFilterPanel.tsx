"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import type { DateRange } from "react-day-picker";
import {
  CheckboxFilterDropdown,
  DateRangeFilterDropdown,
  InputField,
  Select,
  SingleCheckboxFilterDropdown,
} from "@beaulab/ui-admin";

import {
  HOSPITAL_REVIEW_DATE_PRESET_OPTIONS,
  HOSPITAL_REVIEW_METRIC_OPTIONS,
  HOSPITAL_REVIEW_RATING_OPTIONS,
  HOSPITAL_REVIEW_REPORT_STATUS_OPTIONS,
  HOSPITAL_REVIEW_VISIBILITY_OPTIONS,
  type HospitalReviewDatePresetKey,
  type HospitalReviewFilters,
} from "@/lib/hospital-review/list";

type HospitalReviewsFilterPanelProps = {
  searchInput: string;
  draftFilters: HospitalReviewFilters;
  draftDateRange?: DateRange;
  majorCategoryOptions: SelectOption[];
  middleCategoryOptions: SelectOption[];
  isRatingDropdownOpen: boolean;
  isDatePickerOpen: boolean;
  ratingDropdownRef: React.RefObject<HTMLDivElement | null>;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onToggleRatingDropdown: () => void;
  onToggleDatePicker: () => void;
  onMajorCategoryChange: (value: string) => void;
  onMiddleCategoryChange: (value: string) => void;
  onToggleRating: (value: string) => void;
  onToggleAllRating: () => void;
  onVisibilityChange: (value: string) => void;
  onReportStatusChange: (value: string) => void;
  onMetricFieldChange: (value: string) => void;
  onMetricMinChange: (value: string) => void;
  onMetricMaxChange: (value: string) => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: HospitalReviewDatePresetKey) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

type SelectOption = {
  value: string;
  label: string;
};

export function HospitalReviewsFilterPanel({
  searchInput,
  draftFilters,
  draftDateRange,
  majorCategoryOptions,
  middleCategoryOptions,
  isRatingDropdownOpen,
  isDatePickerOpen,
  ratingDropdownRef,
  datePickerRef,
  onSearchChange,
  onToggleRatingDropdown,
  onToggleDatePicker,
  onMajorCategoryChange,
  onMiddleCategoryChange,
  onToggleRating,
  onToggleAllRating,
  onVisibilityChange,
  onReportStatusChange,
  onMetricFieldChange,
  onMetricMinChange,
  onMetricMaxChange,
  onApplyDateRange,
  onApplyDatePreset,
  onApplyFilters,
  onResetFilters,
}: HospitalReviewsFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";
  const isMetricMissing = !draftFilters.metricField && (draftFilters.metricMin !== "" || draftFilters.metricMax !== "");
  const isMetricRangeInvalid =
    draftFilters.metricMin !== "" &&
    draftFilters.metricMax !== "" &&
    Number(draftFilters.metricMax) < Number(draftFilters.metricMin);
  const handleEnterToSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (isMetricRangeInvalid) return;
      onApplyFilters();
    }
  };

  return (
    <ListFilterPanel>
      <div className="staff-list-filter-layout staff-list-filter-layout-content">
        <div
          role="group"
          aria-label="목록 필터"
          className="staff-list-filter-fields staff-list-filter-fields-content staff-list-filter-fields-reviews"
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
              presetOptions={HOSPITAL_REVIEW_DATE_PRESET_OPTIONS}
              onToggleOpen={onToggleDatePicker}
              onSelect={onApplyDateRange}
              onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as HospitalReviewDatePresetKey)}
              onReset={() => {
                onApplyDateRange(undefined);
                onToggleDatePicker();
              }}
              onConfirm={onToggleDatePicker}
            />
          </div>
          <div className="staff-content-filter-category staff-filter-row">
            <span className={inlineLabelClass}>카테고리</span>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
              <Select
                value={draftFilters.majorCategoryId}
                options={majorCategoryOptions}
                showPlaceholderOption={false}
                onChange={onMajorCategoryChange}
                className=""
              />
              <Select
                value={draftFilters.middleCategoryId}
                options={middleCategoryOptions}
                showPlaceholderOption={false}
                disabled={!draftFilters.majorCategoryId}
                onChange={onMiddleCategoryChange}
                className=""
              />
            </div>
          </div>
          <div className="staff-content-filter-metric staff-filter-row">
            <span className={inlineLabelClass}>지표</span>
            <div className="grid min-w-0 flex-1 grid-cols-[minmax(7rem,0.9fr)_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
              <div className="min-w-0">
                <Select
                  value={draftFilters.metricField}
                  options={HOSPITAL_REVIEW_METRIC_OPTIONS}
                  showPlaceholderOption={false}
                  onChange={onMetricFieldChange}
                  className=""
                />
              </div>
              <div className="min-w-0">
                <InputField
                  type="number"
                  min="0"
                  value={draftFilters.metricMin}
                  onChange={(event) => onMetricMinChange(event.target.value)}
                  onKeyDown={handleEnterToSearch}
                  placeholder="최소"
                  aria-label="최소값"
                  className="bg-white"
                  error={isMetricRangeInvalid}
                />
              </div>
              <span className="text-sm text-gray-400">~</span>
              <div className="min-w-0">
                <InputField
                  type="number"
                  min="0"
                  value={draftFilters.metricMax}
                  onChange={(event) => onMetricMaxChange(event.target.value)}
                  onKeyDown={handleEnterToSearch}
                  placeholder="최대"
                  aria-label="최대값"
                  className="bg-white"
                  error={isMetricRangeInvalid}
                />
              </div>
            </div>
          </div>
          <div className="staff-content-filter-secondary staff-filter-row">
            <span className={inlineLabelClass}>평점</span>
            <CheckboxFilterDropdown
              label="평점"
              hideLabel
              containerRef={ratingDropdownRef}
              selectedValues={draftFilters.ratings}
              options={HOSPITAL_REVIEW_RATING_OPTIONS}
              isOpen={isRatingDropdownOpen}
              onToggleOpen={onToggleRatingDropdown}
              onToggleValue={onToggleRating}
              onToggleAll={onToggleAllRating}
              emptyLabel="전체"
              selectionDisplay="count"
            />
          </div>
          <div className="staff-content-filter-visibility staff-filter-row">
            <span className={inlineLabelClass}>공개여부</span>
            <div className="min-w-0 flex-1">
              <SingleCheckboxFilterDropdown
                label="공개여부"
                hideLabel
                value={draftFilters.visibilityStatus}
                options={HOSPITAL_REVIEW_VISIBILITY_OPTIONS}
                onChange={onVisibilityChange}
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
                options={HOSPITAL_REVIEW_REPORT_STATUS_OPTIONS}
                onChange={onReportStatusChange}
              />
            </div>
          </div>

          <div className="staff-list-filter-error" role="alert">
            {isMetricRangeInvalid ? (
              <p role="alert" className="text-xs text-error-500">
                지표 최대값은 최소값 이상이어야 합니다.
              </p>
            ) : isMetricMissing ? (
              <p role="alert" className="text-xs text-error-500">
                범위를 적용할 지표를 선택해 주세요.
              </p>
            ) : null}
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
                placeholder="닉네임, 병의원명, 의료진명 검색"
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
              disabled={isMetricRangeInvalid}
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
    </ListFilterPanel>
  );
}
