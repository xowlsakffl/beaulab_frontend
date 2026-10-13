"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import type { DateRange } from "react-day-picker";
import { DateRangeFilterDropdown, InputField, Select, SingleCheckboxFilterDropdown } from "@beaulab/ui-admin";

import {
  HOSPITAL_EVENT_DB_ALLOW_STATUS_OPTIONS,
  HOSPITAL_EVENT_DB_AMOUNT_METRIC_OPTIONS,
  HOSPITAL_EVENT_DB_CONTACT_METHOD_OPTIONS,
  HOSPITAL_EVENT_DB_DATE_PRESET_OPTIONS,
  HOSPITAL_EVENT_DB_PREFERRED_TIME_OPTIONS,
  HOSPITAL_EVENT_DB_STATUS_OPTIONS,
  type HospitalEventDBAmountMetric,
  type HospitalEventDBDatePresetKey,
  type HospitalEventDBFilters,
} from "@/lib/hospital-event-db/list";

type HospitalEventDBsFilterPanelProps = {
  searchInput: string;
  draftFilters: HospitalEventDBFilters;
  draftDateRange?: DateRange;
  isDatePickerOpen: boolean;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onToggleDatePicker: () => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: HospitalEventDBDatePresetKey) => void;
  onContactMethodChange: (value: string) => void;
  onPreferredTimeChange: (value: string) => void;
  onAmountMetricChange: (value: HospitalEventDBAmountMetric) => void;
  onAmountMinChange: (value: string) => void;
  onAmountMaxChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onAllowStatusChange: (value: string) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function HospitalEventDBsFilterPanel({
  searchInput,
  draftFilters,
  draftDateRange,
  isDatePickerOpen,
  datePickerRef,
  onSearchChange,
  onToggleDatePicker,
  onApplyDateRange,
  onApplyDatePreset,
  onContactMethodChange,
  onPreferredTimeChange,
  onAmountMetricChange,
  onAmountMinChange,
  onAmountMaxChange,
  onStatusChange,
  onAllowStatusChange,
  onApplyFilters,
  onResetFilters,
}: HospitalEventDBsFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";
  const isAmountRangeInvalid =
    draftFilters.amountMin !== "" &&
    draftFilters.amountMax !== "" &&
    Number(draftFilters.amountMax) < Number(draftFilters.amountMin);

  const handleEnterToSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;

    event.preventDefault();
    if (isAmountRangeInvalid) return;
    onApplyFilters();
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
                  presetOptions={HOSPITAL_EVENT_DB_DATE_PRESET_OPTIONS}
                  onToggleOpen={onToggleDatePicker}
                  onSelect={onApplyDateRange}
                  onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as HospitalEventDBDatePresetKey)}
                  onReset={() => {
                    onApplyDateRange(undefined);
                    onToggleDatePicker();
                  }}
                  onConfirm={onToggleDatePicker}
                />
              </div>
            </div>
            <div className="staff-content-filter-category staff-filter-row">
              <span className={inlineLabelClass}>연락수단</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="연락수단"
                  hideLabel
                  value={draftFilters.contactMethod}
                  options={HOSPITAL_EVENT_DB_CONTACT_METHOD_OPTIONS}
                  onChange={onContactMethodChange}
                />
              </div>
            </div>
            <div className="staff-content-filter-visibility staff-filter-row">
              <span className={inlineLabelClass}>선호시간</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="선호시간"
                  hideLabel
                  value={draftFilters.preferredTime}
                  options={HOSPITAL_EVENT_DB_PREFERRED_TIME_OPTIONS}
                  onChange={onPreferredTimeChange}
                />
              </div>
            </div>
            <div className="staff-content-filter-secondary staff-filter-row">
              <span className={inlineLabelClass}>상담여부</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="상담여부"
                  hideLabel
                  value={draftFilters.status}
                  options={HOSPITAL_EVENT_DB_STATUS_OPTIONS}
                  onChange={onStatusChange}
                />
              </div>
            </div>
            <div className="staff-content-filter-status staff-filter-row">
              <span className={inlineLabelClass}>검증상태</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="검증상태"
                  hideLabel
                  value={draftFilters.allowStatus}
                  options={HOSPITAL_EVENT_DB_ALLOW_STATUS_OPTIONS}
                  onChange={onAllowStatusChange}
                />
              </div>
            </div>
            <AmountRangeFilter
              className="staff-content-filter-metric"
              label="금액"
              metricValue={draftFilters.amountMetric}
              minValue={draftFilters.amountMin}
              maxValue={draftFilters.amountMax}
              onMetricChange={(value) => onAmountMetricChange(value as HospitalEventDBAmountMetric)}
              onMinChange={onAmountMinChange}
              onMaxChange={onAmountMaxChange}
              onEnter={handleEnterToSearch}
              error={isAmountRangeInvalid}
            />

            <div className="staff-list-filter-error" role="alert">
              {isAmountRangeInvalid ? (
                <p className="text-xs text-error-500">금액 최대값은 최소값 이상이어야 합니다.</p>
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
                  placeholder="EDID, 병의원, 이벤트, 이름, 전화번호 검색"
                  className="w-full bg-white"
                />
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <ListSearchButton
                type="button"
                variant="brand"
                size="filter"
                onClick={onApplyFilters}
                className="shrink-0"
                disabled={isAmountRangeInvalid}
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

function AmountRangeFilter({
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
  metricValue: HospitalEventDBAmountMetric;
  minValue: string;
  maxValue: string;
  onMetricChange: (value: string) => void;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  onEnter: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  error?: boolean;
}) {
  return (
    <div className={["staff-filter-row", className].filter(Boolean).join(" ")}>
      <span className="staff-filter-inline-label">{label}</span>
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_auto_minmax(0,0.8fr)] items-center gap-2">
        <Select
          value={metricValue}
          options={HOSPITAL_EVENT_DB_AMOUNT_METRIC_OPTIONS}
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
          placeholder="0"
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
          placeholder="999999999"
          className="bg-white"
          error={error}
        />
      </div>
    </div>
  );
}
