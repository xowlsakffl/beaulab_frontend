"use client";

import { ListSearchInput, ListSearchButton, ListResetButton, ListFilterPanel } from "@/components/common/ListBoard";
import React from "react";
import type { DateRange } from "react-day-picker";
import { DateRangeFilterDropdown, Select, InputField, SingleCheckboxFilterDropdown } from "@beaulab/ui-admin";

import {
  REPORTED_CONTENT_DATE_PRESET_OPTIONS,
  REPORTED_CONTENT_DATE_TYPE_OPTIONS,
  REPORTED_CONTENT_REASON_OPTIONS,
  REPORTED_CONTENT_STATUS_OPTIONS,
  REPORTED_CONTENT_VISIBILITY_OPTIONS,
  REPORTED_CONTENT_WARNING_OPTIONS,
  type ReportedContentDatePresetKey,
  type ReportedContentDateType,
  type ReportedContentFilters,
  type ReportedContentOption,
} from "@/lib/reported-content/list";

type ReportedContentFilterPanelProps = {
  searchInput: string;
  draftFilters: ReportedContentFilters;
  draftDateRange?: DateRange;
  isDatePickerOpen: boolean;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onDateTypeChange: (value: string) => void;
  onToggleDatePicker: () => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: ReportedContentDatePresetKey) => void;
  onReportReasonChange: (value: string) => void;
  onReportCountMinChange: (value: string) => void;
  onReportCountMaxChange: (value: string) => void;
  onVisibilityChange: (value: string) => void;
  onReportStatusChange: (value: string) => void;
  onWarningStatusChange: (value: string) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
  dateTypeOptions?: ReportedContentOption<ReportedContentDateType>[];
  reportStatusOptions?: ReportedContentOption[];
  searchInputPlaceholder?: string;
  reportStatusLabel?: string;
  showVisibilityFilter?: boolean;
  showReportStatusFilter?: boolean;
  showReportCountFilter?: boolean;
  showWarningFilter?: boolean;
};

export function ReportedContentFilterPanel({
  searchInput,
  draftFilters,
  draftDateRange,
  isDatePickerOpen,
  datePickerRef,
  onSearchChange,
  onDateTypeChange,
  onToggleDatePicker,
  onApplyDateRange,
  onApplyDatePreset,
  onReportReasonChange,
  onReportCountMinChange,
  onReportCountMaxChange,
  onVisibilityChange,
  onReportStatusChange,
  onWarningStatusChange,
  onApplyFilters,
  onResetFilters,
  dateTypeOptions = REPORTED_CONTENT_DATE_TYPE_OPTIONS,
  reportStatusOptions = REPORTED_CONTENT_STATUS_OPTIONS,
  searchInputPlaceholder,
  reportStatusLabel = "신고상태",
  showVisibilityFilter = true,
  showReportStatusFilter = true,
  showReportCountFilter = true,
  showWarningFilter = true,
}: ReportedContentFilterPanelProps) {
  const filterRowClass = "staff-filter-row";
  const inlineLabelClass = "staff-filter-inline-label";
  const isReportCountRangeInvalid =
    showReportCountFilter &&
    draftFilters.reportCountMin !== "" &&
    draftFilters.reportCountMax !== "" &&
    Number(draftFilters.reportCountMax) < Number(draftFilters.reportCountMin);
  const handleEnterToSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (isReportCountRangeInvalid) return;
      onApplyFilters();
    }
  };
  const reportCountFilter = showReportCountFilter ? (
    <div className={`${filterRowClass} staff-content-filter-metric`}>
      <span className={inlineLabelClass}>신고횟수</span>
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        <InputField
          type="number"
          min="0"
          value={draftFilters.reportCountMin}
          onChange={(event) => onReportCountMinChange(event.target.value)}
          onKeyDown={handleEnterToSearch}
          placeholder="0"
          className="bg-white"
          error={isReportCountRangeInvalid}
        />
        <span className="text-sm text-gray-400">~</span>
        <InputField
          type="number"
          min="0"
          value={draftFilters.reportCountMax}
          onChange={(event) => onReportCountMaxChange(event.target.value)}
          onKeyDown={handleEnterToSearch}
          placeholder="100"
          className="bg-white"
          error={isReportCountRangeInvalid}
        />
      </div>
    </div>
  ) : null;
  const warningFilter = showWarningFilter ? (
    <div className={`${filterRowClass} staff-content-filter-status`}>
      <span className={inlineLabelClass}>경고</span>
      <div className="min-w-0 flex-1">
        <SingleCheckboxFilterDropdown
          label="경고"
          hideLabel
          value={draftFilters.warningStatus}
          options={REPORTED_CONTENT_WARNING_OPTIONS}
          onChange={onWarningStatusChange}
        />
      </div>
    </div>
  ) : null;
  const visibilityFilter = showVisibilityFilter ? (
    <div className={`${filterRowClass} staff-content-filter-visibility`}>
      <span className={inlineLabelClass}>공개여부</span>
      <div className="min-w-0 flex-1">
        <SingleCheckboxFilterDropdown
          label="공개여부"
          hideLabel
          value={draftFilters.visibilityStatus}
          options={REPORTED_CONTENT_VISIBILITY_OPTIONS}
          onChange={onVisibilityChange}
        />
      </div>
    </div>
  ) : null;
  const reportStatusFilter = showReportStatusFilter ? (
    <div className={`${filterRowClass} staff-content-filter-secondary`}>
      <span className={inlineLabelClass}>{reportStatusLabel}</span>
      <div className="min-w-0 flex-1">
        <SingleCheckboxFilterDropdown
          label={reportStatusLabel}
          hideLabel
          value={draftFilters.reportStatus}
          options={reportStatusOptions}
          onChange={onReportStatusChange}
        />
      </div>
    </div>
  ) : null;
  const searchFilter = (
    <div className="staff-list-filter-search">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="sr-only">검색</span>
        <div className="min-w-0 flex-1">
          <ListSearchInput
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={handleEnterToSearch}
            placeholder={searchInputPlaceholder ?? "ID, 닉네임, 병의원명, 내용 검색"}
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
          disabled={isReportCountRangeInvalid}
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
  );

  return (
    <ListFilterPanel>
      <div className="staff-list-filter-layout staff-list-filter-layout-content">
        <div
          className={`staff-list-filter-fields staff-list-filter-fields-content staff-list-filter-fields-reports ${!showVisibilityFilter && !showReportStatusFilter && !showReportCountFilter ? "staff-list-filter-fields-chat-reports" : ""}`}
        >
          <div className={`${filterRowClass} staff-content-filter-period`}>
            <span className={inlineLabelClass}>기간</span>
            <div className="grid min-w-0 flex-1 grid-cols-[120px_minmax(0,1fr)] gap-2">
              <Select
                aria-label="기간 기준"
                value={draftFilters.dateType}
                options={dateTypeOptions}
                showPlaceholderOption={false}
                onChange={(value) => onDateTypeChange(value as ReportedContentDateType)}
              />
              <DateRangeFilterDropdown
                label="기간"
                hideLabel
                containerRef={datePickerRef}
                value={draftFilters.dateRange}
                selected={draftDateRange}
                isOpen={isDatePickerOpen}
                presetOptions={REPORTED_CONTENT_DATE_PRESET_OPTIONS}
                onToggleOpen={onToggleDatePicker}
                onSelect={onApplyDateRange}
                onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as ReportedContentDatePresetKey)}
                onReset={() => {
                  onApplyDateRange(undefined);
                  onToggleDatePicker();
                }}
                onConfirm={onToggleDatePicker}
              />
            </div>
          </div>

          <div className={`${filterRowClass} staff-content-filter-category`}>
            <span className={inlineLabelClass}>신고사유</span>
            <div className="min-w-0 flex-1">
              <SingleCheckboxFilterDropdown
                label="신고사유"
                hideLabel
                value={draftFilters.reportReason}
                options={REPORTED_CONTENT_REASON_OPTIONS}
                onChange={onReportReasonChange}
              />
            </div>
          </div>

          {reportCountFilter}

          {visibilityFilter}
          {reportStatusFilter}
          {warningFilter}

          <div className="staff-list-filter-error" role="alert">
            {isReportCountRangeInvalid ? (
              <p className="text-xs text-error-500">신고횟수 최대값은 최소값 이상이어야 합니다.</p>
            ) : null}
          </div>
        </div>
        {searchFilter}
      </div>
    </ListFilterPanel>
  );
}
