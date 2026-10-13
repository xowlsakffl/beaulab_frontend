import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import Link from "next/link";
import React from "react";
import type { DateRange } from "react-day-picker";
import {
  Button,
  CheckboxFilterDropdown,
  DateRangeFilterDropdown,
  InputField,
  Select,
  SingleCheckboxFilterDropdown,
  SquarePlus,
} from "@beaulab/ui-admin";

import { Can } from "@/components/common/guard";
import {
  DATE_PRESET_OPTIONS,
  VIDEO_ADMIN_STATUS_OPTIONS,
  VIDEO_HOSPITAL_STATUS_OPTIONS,
  VIDEO_METRIC_OPTIONS,
  VIDEO_REPORT_STATUS_OPTIONS,
  type DatePresetKey,
  type Filters,
  type VideoMetric,
} from "@/lib/video/list";

type SelectOption = {
  value: string;
  label: string;
};

type VideosFilterPanelProps = {
  searchInput: string;
  draftFilters: Filters;
  draftDateRange?: DateRange;
  categoryOptions: SelectOption[];
  isCategoryDropdownOpen: boolean;
  categoryDropdownRef: React.RefObject<HTMLDivElement | null>;
  onToggleCategoryDropdown: () => void;
  onToggleAllCategories: () => void;
  isDatePickerOpen: boolean;
  isReportStatusDropdownOpen: boolean;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  reportStatusDropdownRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onToggleDatePicker: () => void;
  onToggleReportStatusDropdown: () => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: DatePresetKey) => void;
  onCategoryChange: (value: string) => void;
  onHospitalStatusChange: (value: string) => void;
  onToggleReportStatus: (value: string) => void;
  onToggleAllReportStatus: () => void;
  onMetricChange: (value: VideoMetric) => void;
  onMetricMinChange: (value: string) => void;
  onMetricMaxChange: (value: string) => void;
  onAdminStatusChange: (value: string) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function VideosFilterPanel({
  searchInput,
  draftFilters,
  draftDateRange,
  categoryOptions,
  isCategoryDropdownOpen,
  categoryDropdownRef,
  onToggleCategoryDropdown,
  onToggleAllCategories,
  isDatePickerOpen,
  isReportStatusDropdownOpen,
  datePickerRef,
  reportStatusDropdownRef,
  onSearchChange,
  onToggleDatePicker,
  onToggleReportStatusDropdown,
  onApplyDateRange,
  onApplyDatePreset,
  onCategoryChange,
  onHospitalStatusChange,
  onToggleReportStatus,
  onToggleAllReportStatus,
  onMetricChange,
  onMetricMinChange,
  onMetricMaxChange,
  onAdminStatusChange,
  onApplyFilters,
  onResetFilters,
}: VideosFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";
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
      <div className="space-y-3">
        <div className="staff-list-filter-layout staff-list-filter-layout-content">
          <div
            role="group"
            aria-label="목록 필터"
            className="staff-list-filter-fields staff-list-filter-fields-content"
          >
            <div className="staff-content-filter-period staff-filter-row">
              <span className={inlineLabelClass}>기간</span>
              <div className="min-w-0 flex-1">
                <DateRangeFilterDropdown
                  label="기간"
                  hideLabel
                  containerRef={datePickerRef}
                  value={draftFilters.dateRange}
                  selected={draftDateRange}
                  isOpen={isDatePickerOpen}
                  presetOptions={DATE_PRESET_OPTIONS}
                  onToggleOpen={onToggleDatePicker}
                  onSelect={onApplyDateRange}
                  onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as DatePresetKey)}
                  onReset={() => {
                    onApplyDateRange(undefined);
                    onToggleDatePicker();
                  }}
                  onConfirm={onToggleDatePicker}
                />
              </div>
            </div>
            <div className="staff-content-filter-category staff-filter-row">
              <span className={inlineLabelClass}>카테고리</span>
              <div className="min-w-0 flex-1">
                <CheckboxFilterDropdown
                  label="카테고리"
                  hideLabel
                  containerRef={categoryDropdownRef}
                  selectedValues={draftFilters.categoryIds}
                  options={categoryOptions}
                  isOpen={isCategoryDropdownOpen}
                  onToggleOpen={onToggleCategoryDropdown}
                  onToggleValue={onCategoryChange}
                  onToggleAll={onToggleAllCategories}
                  selectionDisplay="count"
                />
              </div>
            </div>
            <div className="staff-content-filter-visibility staff-filter-row">
              <span className={inlineLabelClass}>공개여부</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="공개여부"
                  hideLabel
                  value={draftFilters.hospitalStatus}
                  options={VIDEO_HOSPITAL_STATUS_OPTIONS}
                  onChange={onHospitalStatusChange}
                />
              </div>
            </div>
            <div className="staff-content-filter-secondary staff-filter-row">
              <span className={inlineLabelClass}>신고상태</span>
              <div className="min-w-0 flex-1">
                <CheckboxFilterDropdown
                  label="신고상태"
                  hideLabel
                  containerRef={reportStatusDropdownRef}
                  selectedValues={draftFilters.reportStatuses}
                  options={VIDEO_REPORT_STATUS_OPTIONS}
                  isOpen={isReportStatusDropdownOpen}
                  onToggleOpen={onToggleReportStatusDropdown}
                  onToggleValue={onToggleReportStatus}
                  onToggleAll={onToggleAllReportStatus}
                  selectionDisplay="count"
                />
              </div>
            </div>
            <MetricRangeFilter
              className="staff-content-filter-metric"
              label="지표"
              metricValue={draftFilters.metric}
              minValue={draftFilters.metricMin}
              maxValue={draftFilters.metricMax}
              onMetricChange={(value) => onMetricChange(value as VideoMetric)}
              onMinChange={onMetricMinChange}
              onMaxChange={onMetricMaxChange}
              onEnter={handleEnterToSearch}
              error={isMetricRangeInvalid}
            />
            <div className="staff-content-filter-status staff-filter-row">
              <span className={inlineLabelClass}>강제중지</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="강제중지"
                  hideLabel
                  value={draftFilters.adminStatus}
                  options={VIDEO_ADMIN_STATUS_OPTIONS}
                  onChange={onAdminStatusChange}
                />
              </div>
            </div>

            <div className="staff-list-filter-error" role="alert">
              {isMetricRangeInvalid ? (
                <p className="text-xs text-error-500">지표 최대값은 최소값 이상이어야 합니다.</p>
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
                  placeholder="VID, 병의원명, 제목 검색"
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
              <Can permission="beaulab.video.create">
                <Link href="/video-manage/videos/new">
                  <Button type="button" variant="brand" size="filter">
                    <SquarePlus className="size-5" />
                    <span>동영상 등록</span>
                  </Button>
                </Link>
              </Can>
            </div>
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}

function MetricRangeFilter({
  className,
  label,
  metricValue,
  minValue,
  maxValue,
  onMetricChange,
  onMinChange,
  onMaxChange,
  onEnter,
  error = false,
}: {
  className?: string;
  label: string;
  metricValue: string;
  minValue: string;
  maxValue: string;
  onMetricChange: (value: string) => void;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  onEnter: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  error?: boolean;
}) {
  const inlineLabelClass = "staff-filter-inline-label";

  return (
    <div className={["staff-filter-row", className].filter(Boolean).join(" ")}>
      <span className={inlineLabelClass}>{label}</span>
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(100px,1.25fr)_minmax(0,0.8fr)_auto_minmax(0,0.8fr)] items-center gap-2">
        <Select
          value={metricValue}
          options={VIDEO_METRIC_OPTIONS}
          showPlaceholderOption={false}
          onChange={onMetricChange}
          className=""
        />
        <InputField
          type="number"
          min="0"
          value={minValue}
          onChange={(event) => onMinChange(event.target.value)}
          onKeyDown={onEnter}
          placeholder="최소"
          aria-label="지표 최소값"
          className="bg-white"
          error={error}
        />
        <span className="text-sm text-gray-400">~</span>
        <InputField
          type="number"
          min="0"
          value={maxValue}
          onChange={(event) => onMaxChange(event.target.value)}
          onKeyDown={onEnter}
          placeholder="최대"
          aria-label="지표 최대값"
          className="bg-white"
          error={error}
        />
      </div>
    </div>
  );
}
