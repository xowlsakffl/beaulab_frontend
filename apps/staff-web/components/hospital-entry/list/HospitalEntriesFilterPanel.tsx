"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import type { DateRange } from "react-day-picker";

import { CheckboxFilterDropdown, DateRangeFilterDropdown } from "@beaulab/ui-admin";

import {
  DATE_PRESET_OPTIONS,
  HOSPITAL_ENTRY_ALLOW_STATUS_OPTIONS,
  type DateFilterKey,
  type DatePresetKey,
  type Filters,
} from "@/lib/hospital-entry/list";

type HospitalEntriesFilterPanelProps = {
  draftFilters: Filters;
  draftDateRange?: DateRange;
  isAllowStatusDropdownOpen: boolean;
  isDatePickerOpen: boolean;
  allowStatusDropdownRef: React.RefObject<HTMLDivElement | null>;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  searchInput: string;
  onSearchChange: (value: string) => void;
  onToggleAllowStatusDropdown: () => void;
  onToggleDatePicker: () => void;
  onToggleAllowStatus: (value: string) => void;
  onToggleAllAllowStatus: () => void;
  onApplyDateRange: (key: DateFilterKey, nextRange?: DateRange) => void;
  onApplyDatePreset: (key: DateFilterKey, preset: DatePresetKey) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function HospitalEntriesFilterPanel({
  draftFilters,
  draftDateRange,
  isAllowStatusDropdownOpen,
  isDatePickerOpen,
  allowStatusDropdownRef,
  datePickerRef,
  searchInput,
  onSearchChange,
  onToggleAllowStatusDropdown,
  onToggleDatePicker,
  onToggleAllowStatus,
  onToggleAllAllowStatus,
  onApplyDateRange,
  onApplyDatePreset,
  onApplyFilters,
  onResetFilters,
}: HospitalEntriesFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";

  return (
    <ListFilterPanel>
      <div className="space-y-3">
        <div className="staff-list-filter-layout">
          <div
            role="group"
            aria-label="목록 필터"
            className="staff-list-filter-fields staff-list-filter-fields-entries"
          >
            <div className="staff-filter-row">
              <span className={inlineLabelClass}>기간</span>
              <DateRangeFilterDropdown
                label="기간"
                hideLabel
                containerRef={datePickerRef}
                value={draftFilters.dateRange}
                selected={draftDateRange}
                isOpen={isDatePickerOpen}
                presetOptions={DATE_PRESET_OPTIONS}
                onToggleOpen={onToggleDatePicker}
                onSelect={(nextRange) => onApplyDateRange("created", nextRange)}
                onPresetSelect={(presetKey) => onApplyDatePreset("created", presetKey as DatePresetKey)}
                onReset={() => {
                  onApplyDateRange("created", undefined);
                  onToggleDatePicker();
                }}
                onConfirm={onToggleDatePicker}
              />
            </div>
            <div className="staff-filter-row">
              <span className={inlineLabelClass}>검수상태</span>
              <CheckboxFilterDropdown
                label="검수상태"
                hideLabel
                containerRef={allowStatusDropdownRef}
                selectedValues={draftFilters.allowStatuses}
                options={HOSPITAL_ENTRY_ALLOW_STATUS_OPTIONS}
                isOpen={isAllowStatusDropdownOpen}
                onToggleOpen={onToggleAllowStatusDropdown}
                onToggleValue={onToggleAllowStatus}
                onToggleAll={onToggleAllAllowStatus}
                selectionDisplay="count"
              />
            </div>
          </div>
          <div className="staff-list-filter-search">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="sr-only">검색</span>
              <div className="min-w-0 flex-1">
                <ListSearchInput
                  value={searchInput}
                  onChange={(event) => onSearchChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      onApplyFilters();
                    }
                  }}
                  placeholder="ID, 병의원명, 대표자, 신청자 검색"
                  className="bg-white"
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
