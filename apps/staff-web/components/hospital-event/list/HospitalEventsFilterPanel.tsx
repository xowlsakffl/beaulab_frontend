"use client";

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
  HOSPITAL_EVENT_ADMIN_STATUS_OPTIONS,
  HOSPITAL_EVENT_ALLOW_STATUS_OPTIONS,
  HOSPITAL_EVENT_AMOUNT_METRIC_OPTIONS,
  HOSPITAL_EVENT_DATE_PRESET_OPTIONS,
  HOSPITAL_EVENT_DATE_TYPE_OPTIONS,
  HOSPITAL_EVENT_QUANTITY_METRIC_OPTIONS,
  type HospitalEventAmountMetric,
  type HospitalEventDatePresetKey,
  type HospitalEventDateType,
  type HospitalEventFilters,
  type HospitalEventQuantityMetric,
} from "@/lib/hospital-event/list";

type SelectOption = {
  value: string;
  label: string;
};

type HospitalEventsFilterPanelProps = {
  searchInput: string;
  draftFilters: HospitalEventFilters;
  draftDateRange?: DateRange;
  majorCategoryOptions: SelectOption[];
  middleCategoryOptions: SelectOption[];
  isDatePickerOpen: boolean;
  isAllowStatusDropdownOpen: boolean;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  allowStatusDropdownRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onToggleDatePicker: () => void;
  onToggleAllowStatusDropdown: () => void;
  onToggleDateType: (value: HospitalEventDateType) => void;
  onToggleAllowStatus: (value: string) => void;
  onToggleAllAllowStatus: () => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: HospitalEventDatePresetKey) => void;
  onAdminStatusChange: (value: string) => void;
  onMajorCategoryChange: (value: string) => void;
  onMiddleCategoryChange: (value: string) => void;
  onQuantityMetricChange: (value: HospitalEventQuantityMetric) => void;
  onQuantityMinChange: (value: string) => void;
  onQuantityMaxChange: (value: string) => void;
  onAmountMetricChange: (value: HospitalEventAmountMetric) => void;
  onAmountMinChange: (value: string) => void;
  onAmountMaxChange: (value: string) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function HospitalEventsFilterPanel({
  searchInput,
  draftFilters,
  draftDateRange,
  majorCategoryOptions,
  middleCategoryOptions,
  isDatePickerOpen,
  isAllowStatusDropdownOpen,
  datePickerRef,
  allowStatusDropdownRef,
  onSearchChange,
  onToggleDatePicker,
  onToggleAllowStatusDropdown,
  onToggleDateType,
  onToggleAllowStatus,
  onToggleAllAllowStatus,
  onApplyDateRange,
  onApplyDatePreset,
  onAdminStatusChange,
  onMajorCategoryChange,
  onMiddleCategoryChange,
  onQuantityMetricChange,
  onQuantityMinChange,
  onQuantityMaxChange,
  onAmountMetricChange,
  onAmountMinChange,
  onAmountMaxChange,
  onApplyFilters,
  onResetFilters,
}: HospitalEventsFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";
  const handleEnterToSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (isRangeInvalid) return;
      onApplyFilters();
    }
  };
  const isQuantityRangeInvalid =
    draftFilters.quantityMin !== "" &&
    draftFilters.quantityMax !== "" &&
    Number(draftFilters.quantityMax) < Number(draftFilters.quantityMin);
  const isAmountRangeInvalid =
    draftFilters.amountMin !== "" &&
    draftFilters.amountMax !== "" &&
    Number(draftFilters.amountMax) < Number(draftFilters.amountMin);
  const isRangeInvalid = isQuantityRangeInvalid || isAmountRangeInvalid;

  return (
    <ListFilterPanel>
      <div className="space-y-3">
        <div className="staff-list-filter-layout staff-list-filter-layout-events">
          <div role="group" aria-label="목록 필터" className="staff-list-filter-fields staff-list-filter-fields-events">
            <div className="staff-event-filter-period staff-filter-row">
              <span className={inlineLabelClass}>기간</span>
              <div className="grid min-w-0 flex-1 grid-cols-[120px_minmax(0,1fr)] gap-2">
                <Select
                  aria-label="기간 기준"
                  value={draftFilters.dateTypes[0] ?? "event_start_at"}
                  options={HOSPITAL_EVENT_DATE_TYPE_OPTIONS}
                  showPlaceholderOption={false}
                  onChange={(value) => onToggleDateType(value as HospitalEventDateType)}
                />
                <DateRangeFilterDropdown
                  label="기간"
                  hideLabel
                  containerRef={datePickerRef}
                  value={draftFilters.dateRange}
                  selected={draftDateRange}
                  isOpen={isDatePickerOpen}
                  presetOptions={HOSPITAL_EVENT_DATE_PRESET_OPTIONS}
                  onToggleOpen={onToggleDatePicker}
                  onSelect={onApplyDateRange}
                  onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as HospitalEventDatePresetKey)}
                  onReset={() => {
                    onApplyDateRange(undefined);
                    onToggleDatePicker();
                  }}
                  onConfirm={onToggleDatePicker}
                />
              </div>
            </div>
            <div className="staff-event-filter-category staff-filter-row">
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
            <div className="staff-event-filter-stop staff-filter-row">
              <span className={inlineLabelClass}>강제중지</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="강제중지"
                  hideLabel
                  value={draftFilters.adminStatus}
                  options={HOSPITAL_EVENT_ADMIN_STATUS_OPTIONS}
                  onChange={onAdminStatusChange}
                />
              </div>
            </div>
            <MetricRangeFilter
              className="staff-event-filter-quantity"
              label="수량"
              metricValue={draftFilters.quantityMetric}
              metricOptions={HOSPITAL_EVENT_QUANTITY_METRIC_OPTIONS}
              minValue={draftFilters.quantityMin}
              maxValue={draftFilters.quantityMax}
              onMetricChange={(value) => onQuantityMetricChange(value as HospitalEventQuantityMetric)}
              onMinChange={onQuantityMinChange}
              onMaxChange={onQuantityMaxChange}
              onEnter={handleEnterToSearch}
              error={isQuantityRangeInvalid}
            />
            <div className="staff-event-filter-approval staff-filter-row">
              <span className={inlineLabelClass}>검수상태</span>
              <div className="min-w-0 flex-1">
                <CheckboxFilterDropdown
                  label="검수상태"
                  hideLabel
                  containerRef={allowStatusDropdownRef}
                  selectedValues={draftFilters.allowStatuses}
                  options={HOSPITAL_EVENT_ALLOW_STATUS_OPTIONS}
                  isOpen={isAllowStatusDropdownOpen}
                  onToggleOpen={onToggleAllowStatusDropdown}
                  onToggleValue={onToggleAllowStatus}
                  onToggleAll={onToggleAllAllowStatus}
                  selectionDisplay="count"
                />
              </div>
            </div>
            <MetricRangeFilter
              className="staff-event-filter-amount"
              label="금액"
              metricValue={draftFilters.amountMetric}
              metricOptions={HOSPITAL_EVENT_AMOUNT_METRIC_OPTIONS}
              minValue={draftFilters.amountMin}
              maxValue={draftFilters.amountMax}
              onMetricChange={(value) => onAmountMetricChange(value as HospitalEventAmountMetric)}
              onMinChange={onAmountMinChange}
              onMaxChange={onAmountMaxChange}
              onEnter={handleEnterToSearch}
              error={isAmountRangeInvalid}
            />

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
                  placeholder="병의원명, 이벤트명, 담당자 검색"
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
              <Can permission="beaulab.hospital_event.create">
                <Link href="/ads-manage/events/new">
                  <Button type="button" variant="brand" size="filter">
                    <SquarePlus className="size-5" />
                    <span>이벤트 등록</span>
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
  metricOptions,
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
  metricOptions: { value: string; label: string }[];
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
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(5.5rem,1fr)_minmax(0,0.75fr)_auto_minmax(0,0.75fr)] items-center gap-2">
        <Select
          value={metricValue}
          options={metricOptions}
          showPlaceholderOption={false}
          onChange={onMetricChange}
          className=""
        />
        <InputField
          type="number"
          aria-label={`${label} 최소값`}
          min="0"
          value={minValue}
          onChange={(event) => onMinChange(event.target.value)}
          onKeyDown={onEnter}
          placeholder="최소"
          className="bg-white"
          error={error}
        />
        <span className="text-sm text-gray-400">~</span>
        <InputField
          type="number"
          aria-label={`${label} 최대값`}
          min="0"
          value={maxValue}
          onChange={(event) => onMaxChange(event.target.value)}
          onKeyDown={onEnter}
          placeholder="최대"
          className="bg-white"
          error={error}
        />
      </div>
    </div>
  );
}
