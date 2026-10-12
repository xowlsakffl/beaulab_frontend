import React from "react";
import type { DateRange } from "react-day-picker";

import { useHospitalDepartments } from "@/hooks/hospital/useHospitalDepartments";
import {
  Button,
  CheckboxFilterDropdown,
  DateRangeFilterDropdown,
  InputField,
  RotateCcw,
  Search,
} from "@beaulab/ui-admin";

import {
  ALLOW_STATUS_OPTIONS,
  DATE_PRESET_OPTIONS,
  HOSPITAL_STATUS_OPTIONS,
  type DateFilterKey,
  type DatePresetKey,
  type Filters,
} from "@/lib/hospital/list";

type HospitalsFilterPanelProps = {
  filters: Filters;
  selectedDateRange?: DateRange;
  isStatusDropdownOpen: boolean;
  isReviewDropdownOpen: boolean;
  isDepartmentDropdownOpen: boolean;
  isDatePickerOpen: boolean;
  statusDropdownRef: React.RefObject<HTMLDivElement | null>;
  reviewDropdownRef: React.RefObject<HTMLDivElement | null>;
  departmentDropdownRef: React.RefObject<HTMLDivElement | null>;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  searchInput: string;
  onSearchChange: (value: string) => void;
  onToggleStatusDropdown: () => void;
  onToggleReviewDropdown: () => void;
  onToggleDepartmentDropdown: () => void;
  onToggleDatePicker: () => void;
  onToggleHospitalStatus: (value: string) => void;
  onToggleAllHospitalStatus: () => void;
  onToggleReviewStatus: (value: string) => void;
  onToggleAllReviewStatus: () => void;
  onToggleDepartment: (value: string) => void;
  onToggleAllDepartments: () => void;
  onApplyDateRange: (key: DateFilterKey, nextRange?: DateRange) => void;
  onApplyDatePreset: (key: DateFilterKey, preset: DatePresetKey) => void;
  onSearch: () => void;
  onResetFilters: () => void;
  actions?: React.ReactNode;
};

export function HospitalsFilterPanel({
  filters,
  selectedDateRange,
  isStatusDropdownOpen,
  isReviewDropdownOpen,
  isDepartmentDropdownOpen,
  isDatePickerOpen,
  statusDropdownRef,
  reviewDropdownRef,
  departmentDropdownRef,
  datePickerRef,
  searchInput,
  onSearchChange,
  onToggleStatusDropdown,
  onToggleReviewDropdown,
  onToggleDepartmentDropdown,
  onToggleDatePicker,
  onToggleHospitalStatus,
  onToggleAllHospitalStatus,
  onToggleReviewStatus,
  onToggleAllReviewStatus,
  onToggleDepartment,
  onToggleAllDepartments,
  onApplyDateRange,
  onApplyDatePreset,
  onSearch,
  onResetFilters,
  actions,
}: HospitalsFilterPanelProps) {
  const departments = useHospitalDepartments();
  const labelClass = "shrink-0 text-[13px] font-medium whitespace-nowrap text-gray-500";

  return (
    <div className="min-w-0 border-b border-gray-200 bg-white">
      {departments.error && (
        <p role="alert" className="px-5 py-3 text-sm text-error-500">
          {departments.error}
        </p>
      )}
      <div className="flex min-w-0 items-center gap-4 px-5 py-4">
        <div role="group" aria-label="목록 필터" className="flex min-w-0 items-center gap-4">
          <div className="flex w-[280px] shrink-0 items-center gap-2" role="group" aria-label="가입일">
            <span className={labelClass}>가입일</span>
            <DateRangeFilterDropdown
              label="가입일"
              density="compact"
              hideLabel
              containerRef={datePickerRef}
              value={filters.dateRange}
              placeholder="전체 기간"
              selected={selectedDateRange}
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
              confirmLabel="닫기"
            />
          </div>
          <div className="flex w-[150px] shrink-0 items-center gap-2" role="group" aria-label="분과">
            <span className={labelClass}>분과</span>
            <CheckboxFilterDropdown
              label="분과"
              density="compact"
              selectionDisplay="count"
              hideLabel
              containerRef={departmentDropdownRef}
              selectedValues={filters.departments}
              options={departments.allOptions}
              isOpen={isDepartmentDropdownOpen}
              onToggleOpen={onToggleDepartmentDropdown}
              onToggleValue={onToggleDepartment}
              onToggleAll={onToggleAllDepartments}
            />
          </div>
          <div className="flex w-[180px] shrink-0 items-center gap-2" role="group" aria-label="병의원상태">
            <span className={labelClass}>병의원상태</span>
            <CheckboxFilterDropdown
              label="병의원상태"
              density="compact"
              selectionDisplay="count"
              hideLabel
              containerRef={statusDropdownRef}
              selectedValues={filters.hospitalStatuses}
              options={HOSPITAL_STATUS_OPTIONS}
              isOpen={isStatusDropdownOpen}
              onToggleOpen={onToggleStatusDropdown}
              onToggleValue={onToggleHospitalStatus}
              onToggleAll={onToggleAllHospitalStatus}
            />
          </div>
          <div className="flex w-[170px] shrink-0 items-center gap-2" role="group" aria-label="검수상태">
            <span className={labelClass}>검수상태</span>
            <CheckboxFilterDropdown
              label="검수상태"
              density="compact"
              selectionDisplay="count"
              hideLabel
              containerRef={reviewDropdownRef}
              selectedValues={filters.reviewStatuses}
              options={ALLOW_STATUS_OPTIONS}
              isOpen={isReviewDropdownOpen}
              onToggleOpen={onToggleReviewDropdown}
              onToggleValue={onToggleReviewStatus}
              onToggleAll={onToggleAllReviewStatus}
            />
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div role="search" aria-label="병의원 검색" className="flex w-[304px] shrink-0 items-center gap-2">
            <div className="relative min-w-0 flex-1 [&_input]:pl-8">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-gray-400"
              />
              <InputField
                id="hospital-list-search"
                aria-label="검색"
                density="compact"
                value={searchInput}
                onChange={(event) => onSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    onSearch();
                  }
                }}
                placeholder="UID, 병의원명, 아이디 검색"
                className="bg-white"
              />
            </div>
            <Button
              type="button"
              variant="brand"
              onClick={onSearch}
              size="icon"
              aria-label="검색"
              title="검색"
              className="size-8 shrink-0 rounded-md p-0"
            >
              <Search aria-hidden="true" className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onResetFilters}
              aria-label="검색 초기화"
              title="검색 초기화"
              className="size-8 shrink-0 rounded-md border-gray-200 p-0 text-gray-500 shadow-none"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
            </Button>
          </div>
          {actions ? <div className="flex shrink-0 items-center">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}
