import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";

import {
  Button,
  CheckboxFilterDropdown,
  DateRangeFilterDropdown,
  SquarePlus,
  type CheckboxFilterOption,
} from "@beaulab/ui-admin";
import type { DateRange } from "react-day-picker";

import { Can } from "@/components/common/guard";
import type { DatePresetKey } from "@/lib/notice/list";

type NoticesFilterPanelProps = {
  searchInput: string;
  draftStatuses: string[];
  draftChannels: string[];
  draftDateLabel: string;
  draftDateRange?: DateRange;
  isStatusDropdownOpen: boolean;
  isChannelDropdownOpen: boolean;
  isDatePickerOpen: boolean;
  statusDropdownRef: React.RefObject<HTMLDivElement | null>;
  channelDropdownRef: React.RefObject<HTMLDivElement | null>;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  statusOptions: CheckboxFilterOption[];
  channelOptions: CheckboxFilterOption[];
  datePresetOptions: readonly { key: string; label: string }[];
  onSearchChange: (value: string) => void;
  onToggleStatusDropdown: () => void;
  onToggleChannelDropdown: () => void;
  onToggleDatePicker: () => void;
  onToggleStatus: (value: string) => void;
  onToggleChannel: (value: string) => void;
  onToggleAllStatuses: () => void;
  onToggleAllChannels: () => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: DatePresetKey) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
  onOpenCreate: () => void;
};

export function NoticesFilterPanel({
  searchInput,
  draftStatuses,
  draftChannels,
  draftDateLabel,
  draftDateRange,
  isStatusDropdownOpen,
  isChannelDropdownOpen,
  isDatePickerOpen,
  statusDropdownRef,
  channelDropdownRef,
  datePickerRef,
  statusOptions,
  channelOptions,
  datePresetOptions,
  onSearchChange,
  onToggleStatusDropdown,
  onToggleChannelDropdown,
  onToggleDatePicker,
  onToggleStatus,
  onToggleChannel,
  onToggleAllStatuses,
  onToggleAllChannels,
  onApplyDateRange,
  onApplyDatePreset,
  onApplyFilters,
  onResetFilters,
  onOpenCreate,
}: NoticesFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";

  return (
    <ListFilterPanel>
      <div className="staff-list-filter-layout">
        <div role="group" aria-label="목록 필터" className="staff-list-filter-fields">
          <div className="staff-filter-wide staff-filter-row w-[300px] max-w-full">
            <span className={inlineLabelClass}>기간</span>
            <DateRangeFilterDropdown
              label="등록일"
              hideLabel
              containerRef={datePickerRef}
              value={draftDateLabel}
              selected={draftDateRange}
              isOpen={isDatePickerOpen}
              presetOptions={datePresetOptions}
              onToggleOpen={onToggleDatePicker}
              onSelect={(nextRange) => onApplyDateRange(nextRange)}
              onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as DatePresetKey)}
              onReset={() => {
                onApplyDateRange(undefined);
                onToggleDatePicker();
              }}
              onConfirm={onToggleDatePicker}
            />
          </div>
          <div className="staff-filter-row w-[200px] max-w-full">
            <span className={inlineLabelClass}>채널</span>
            <CheckboxFilterDropdown
              label="채널"
              hideLabel
              containerRef={channelDropdownRef}
              selectedValues={draftChannels}
              options={channelOptions}
              isOpen={isChannelDropdownOpen}
              onToggleOpen={onToggleChannelDropdown}
              onToggleValue={onToggleChannel}
              onToggleAll={onToggleAllChannels}
              allLabel="전체 선택"
              selectionDisplay="count"
            />
          </div>
          <div className="staff-filter-row w-[200px] max-w-full">
            <span className={inlineLabelClass}>공개여부</span>
            <CheckboxFilterDropdown
              label="공개여부"
              hideLabel
              containerRef={statusDropdownRef}
              selectedValues={draftStatuses}
              options={statusOptions}
              isOpen={isStatusDropdownOpen}
              onToggleOpen={onToggleStatusDropdown}
              onToggleValue={onToggleStatus}
              onToggleAll={onToggleAllStatuses}
              selectionDisplay="count"
            />
          </div>
        </div>
        <div className="staff-list-filter-search">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label htmlFor="notice-search" className="sr-only">
              검색
            </label>
            <div className="min-w-0 flex-1">
              <ListSearchInput
                id="notice-search"
                maxLength={100}
                value={searchInput}
                onChange={(event) => onSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    onApplyFilters();
                  }
                }}
                placeholder="ID, 제목, 관리자 검색"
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
            <Can permission="beaulab.notice.create">
              <Button type="button" variant="brand" size="filter" onClick={onOpenCreate}>
                <SquarePlus className="size-5" />
                <span>공지사항 등록</span>
              </Button>
            </Can>
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
