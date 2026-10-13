"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import Link from "next/link";
import React from "react";
import type { DateRange } from "react-day-picker";
import { Button, CheckboxFilterDropdown, DateRangeFilterDropdown, Select, SquarePlus } from "@beaulab/ui-admin";

import { Can } from "@/components/common/guard";
import {
  EVENT_AD_ALLOW_STATUS_OPTIONS,
  EVENT_AD_DATE_PRESET_OPTIONS,
  EVENT_AD_DATE_TYPE_OPTIONS,
  EVENT_AD_PLACEMENT_OPTIONS,
  EVENT_AD_STATUS_OPTIONS,
  type EventAdDatePresetKey,
  type EventAdDateType,
  type EventAdFilters,
} from "@/lib/hospital-event-ad/list";

type EventAdsFilterPanelProps = {
  searchInput: string;
  draftFilters: EventAdFilters;
  draftDateRange?: DateRange;
  isDatePickerOpen: boolean;
  isPlacementDropdownOpen: boolean;
  isAllowStatusDropdownOpen: boolean;
  isAdStatusDropdownOpen: boolean;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  placementDropdownRef: React.RefObject<HTMLDivElement | null>;
  allowStatusDropdownRef: React.RefObject<HTMLDivElement | null>;
  adStatusDropdownRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onToggleDatePicker: () => void;
  onTogglePlacementDropdown: () => void;
  onToggleAllowStatusDropdown: () => void;
  onToggleAdStatusDropdown: () => void;
  onToggleDateType: (value: EventAdDateType) => void;
  onTogglePlacement: (value: string) => void;
  onToggleAllPlacement: () => void;
  onToggleAllowStatus: (value: string) => void;
  onToggleAllAllowStatus: () => void;
  onToggleAdStatus: (value: string) => void;
  onToggleAllAdStatus: () => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: EventAdDatePresetKey) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function EventAdsFilterPanel({
  searchInput,
  draftFilters,
  draftDateRange,
  isDatePickerOpen,
  isPlacementDropdownOpen,
  isAllowStatusDropdownOpen,
  isAdStatusDropdownOpen,
  datePickerRef,
  placementDropdownRef,
  allowStatusDropdownRef,
  adStatusDropdownRef,
  onSearchChange,
  onToggleDatePicker,
  onTogglePlacementDropdown,
  onToggleAllowStatusDropdown,
  onToggleAdStatusDropdown,
  onToggleDateType,
  onTogglePlacement,
  onToggleAllPlacement,
  onToggleAllowStatus,
  onToggleAllAllowStatus,
  onToggleAdStatus,
  onToggleAllAdStatus,
  onApplyDateRange,
  onApplyDatePreset,
  onApplyFilters,
  onResetFilters,
}: EventAdsFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";

  const handleEnterToSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onApplyFilters();
    }
  };

  return (
    <ListFilterPanel>
      <div className="staff-list-filter-layout staff-list-filter-layout-ads">
        <div role="group" aria-label="목록 필터" className="staff-list-filter-fields staff-list-filter-fields-ads">
          <div className="staff-filter-row">
            <span className={inlineLabelClass}>기간</span>
            <div className="grid min-w-0 flex-1 grid-cols-[112px_minmax(0,1fr)] gap-2">
              <Select
                aria-label="기간 기준"
                value={draftFilters.dateTypes[0] ?? "created_at"}
                options={EVENT_AD_DATE_TYPE_OPTIONS}
                showPlaceholderOption={false}
                onChange={(value) => onToggleDateType(value as EventAdDateType)}
              />
              <DateRangeFilterDropdown
                label="기간"
                hideLabel
                containerRef={datePickerRef}
                value={draftFilters.dateRange}
                selected={draftDateRange}
                isOpen={isDatePickerOpen}
                presetOptions={EVENT_AD_DATE_PRESET_OPTIONS}
                onToggleOpen={onToggleDatePicker}
                onSelect={onApplyDateRange}
                onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as EventAdDatePresetKey)}
                onReset={() => {
                  onApplyDateRange(undefined);
                  onToggleDatePicker();
                }}
                onConfirm={onToggleDatePicker}
              />
            </div>
          </div>
          <div className="staff-filter-row w-[200px] max-w-full">
            <span className={inlineLabelClass}>광고위치</span>
            <div className="min-w-0 flex-1">
              <CheckboxFilterDropdown
                label="광고위치"
                hideLabel
                containerRef={placementDropdownRef}
                selectedValues={draftFilters.placements}
                options={EVENT_AD_PLACEMENT_OPTIONS}
                isOpen={isPlacementDropdownOpen}
                onToggleOpen={onTogglePlacementDropdown}
                onToggleValue={onTogglePlacement}
                onToggleAll={onToggleAllPlacement}
                selectionDisplay="count"
              />
            </div>
          </div>
          <div className="staff-filter-row w-[200px] max-w-full">
            <span className={inlineLabelClass}>검수상태</span>
            <div className="min-w-0 flex-1">
              <CheckboxFilterDropdown
                label="검수상태"
                hideLabel
                containerRef={allowStatusDropdownRef}
                selectedValues={draftFilters.allowStatuses}
                options={EVENT_AD_ALLOW_STATUS_OPTIONS}
                isOpen={isAllowStatusDropdownOpen}
                onToggleOpen={onToggleAllowStatusDropdown}
                onToggleValue={onToggleAllowStatus}
                onToggleAll={onToggleAllAllowStatus}
                selectionDisplay="count"
              />
            </div>
          </div>
          <div className="staff-filter-row w-[200px] max-w-full">
            <span className={inlineLabelClass}>광고상태</span>
            <div className="min-w-0 flex-1">
              <CheckboxFilterDropdown
                label="광고상태"
                hideLabel
                containerRef={adStatusDropdownRef}
                selectedValues={draftFilters.adStatuses}
                options={EVENT_AD_STATUS_OPTIONS}
                isOpen={isAdStatusDropdownOpen}
                onToggleOpen={onToggleAdStatusDropdown}
                onToggleValue={onToggleAdStatus}
                onToggleAll={onToggleAllAdStatus}
                selectionDisplay="count"
              />
            </div>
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
            />
            <ListResetButton
              type="button"
              variant="brandOutline"
              size="filter"
              onClick={onResetFilters}
              className="shrink-0"
            />
            <Can permission="beaulab.hospital_event_ad.create">
              <Link href="/ads-manage/event-ads/new">
                <Button type="button" variant="brand" size="filter">
                  <SquarePlus className="size-5" />
                  <span>광고 등록</span>
                </Button>
              </Link>
            </Can>
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
