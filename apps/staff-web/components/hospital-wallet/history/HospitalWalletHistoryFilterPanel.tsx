"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import type { DateRange } from "react-day-picker";
import { CheckboxFilterDropdown, DateRangeFilterDropdown } from "@beaulab/ui-admin";

import {
  CHARGE_STATUS_OPTIONS,
  WALLET_OPERATION_DATE_PRESETS,
  type WalletOperationDatePresetKey,
  type WalletOperationFilters,
  type WalletOperationStatus,
  type WalletOperationTypeGroup,
} from "@/lib/hospital-wallet/history";

type HospitalWalletHistoryFilterPanelProps = {
  tab: WalletOperationTypeGroup;
  searchInput: string;
  draftFilters: WalletOperationFilters;
  draftDateRange?: DateRange;
  datePickerOpen: boolean;
  statusDropdownOpen: boolean;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  statusDropdownRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onToggleDatePicker: () => void;
  onToggleStatusDropdown: () => void;
  onToggleStatus: (value: WalletOperationStatus) => void;
  onToggleAllStatuses: () => void;
  onApplyDateRange: (range?: DateRange) => void;
  onApplyDatePreset: (preset: WalletOperationDatePresetKey) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function HospitalWalletHistoryFilterPanel({
  tab,
  searchInput,
  draftFilters,
  draftDateRange,
  datePickerOpen,
  statusDropdownOpen,
  datePickerRef,
  statusDropdownRef,
  onSearchChange,
  onToggleDatePicker,
  onToggleStatusDropdown,
  onToggleStatus,
  onToggleAllStatuses,
  onApplyDateRange,
  onApplyDatePreset,
  onApplyFilters,
  onResetFilters,
}: HospitalWalletHistoryFilterPanelProps) {
  const filterRowClass = "staff-filter-row";
  const labelClass = "staff-filter-inline-label";

  return (
    <ListFilterPanel>
      <div className="space-y-3">
        <div className="staff-list-filter-layout">
          <div
            role="group"
            aria-label="목록 필터"
            className="staff-list-filter-fields staff-list-filter-fields-wallet-history"
          >
            <div className={filterRowClass}>
              <span className={labelClass}>거래일</span>
              <div className="min-w-0 flex-1">
                <DateRangeFilterDropdown
                  label="거래일"
                  hideLabel
                  containerRef={datePickerRef}
                  value={draftFilters.dateRange}
                  selected={draftDateRange}
                  isOpen={datePickerOpen}
                  presetOptions={WALLET_OPERATION_DATE_PRESETS}
                  onToggleOpen={onToggleDatePicker}
                  onSelect={onApplyDateRange}
                  onPresetSelect={(value) => onApplyDatePreset(value as WalletOperationDatePresetKey)}
                  onReset={() => onApplyDateRange(undefined)}
                  onConfirm={onToggleDatePicker}
                />
              </div>
            </div>
            {tab === "CHARGE" ? (
              <div className={filterRowClass}>
                <span className={labelClass}>입금상태</span>
                <div className="min-w-0 flex-1">
                  <CheckboxFilterDropdown
                    label="입금상태"
                    hideLabel
                    containerRef={statusDropdownRef}
                    selectedValues={draftFilters.statuses}
                    options={CHARGE_STATUS_OPTIONS}
                    isOpen={statusDropdownOpen}
                    onToggleOpen={onToggleStatusDropdown}
                    onToggleValue={(value) => onToggleStatus(value as WalletOperationStatus)}
                    onToggleAll={onToggleAllStatuses}
                    selectionDisplay="count"
                  />
                </div>
              </div>
            ) : null}
          </div>
          <div className="staff-list-filter-search">
            <div className={`${filterRowClass} min-w-0 flex-1`}>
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
                  placeholder="병의원, 담당자를 입력해 주세요."
                  className="bg-white"
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              <ListSearchButton type="button" variant="brand" size="filter" onClick={onApplyFilters} />
              <ListResetButton type="button" variant="brandOutline" size="filter" onClick={onResetFilters} />
            </div>
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
