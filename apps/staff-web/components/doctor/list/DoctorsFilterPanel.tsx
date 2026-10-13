import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import Link from "next/link";
import React from "react";
import type { DateRange } from "react-day-picker";

import { Can } from "@/components/common/guard";
import {
  Button,
  CheckboxFilterDropdown,
  DateRangeFilterDropdown,
  InputField,
  Select,
  SquarePlus,
} from "@beaulab/ui-admin";

import {
  DATE_PRESET_OPTIONS,
  DOCTOR_APPROVAL_STATUS_OPTIONS,
  DOCTOR_METRIC_OPTIONS,
  DOCTOR_POSITION_OPTIONS,
  DOCTOR_SPECIALIST_FIELD_OPTIONS,
  type DateFilterKey,
  type DatePresetKey,
  type Filters,
} from "@/lib/doctor/list";

type DoctorsFilterPanelProps = {
  draftFilters: Filters;
  draftDateRange?: DateRange;
  isApprovalStatusDropdownOpen: boolean;
  isPositionDropdownOpen: boolean;
  isSpecialistFieldDropdownOpen: boolean;
  isCategoryDropdownOpen: boolean;
  isDatePickerOpen: boolean;
  approvalStatusDropdownRef: React.RefObject<HTMLDivElement | null>;
  positionDropdownRef: React.RefObject<HTMLDivElement | null>;
  specialistFieldDropdownRef: React.RefObject<HTMLDivElement | null>;
  categoryDropdownRef: React.RefObject<HTMLDivElement | null>;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  categoryOptions: { value: string; label: string }[];
  searchInput: string;
  onSearchChange: (value: string) => void;
  onToggleApprovalStatusDropdown: () => void;
  onTogglePositionDropdown: () => void;
  onToggleSpecialistFieldDropdown: () => void;
  onToggleCategoryDropdown: () => void;
  onToggleDatePicker: () => void;
  onToggleApprovalStatus: (value: string) => void;
  onTogglePosition: (value: string) => void;
  onToggleSpecialistField: (value: string) => void;
  onToggleCategory: (value: string) => void;
  onToggleAllApprovalStatus: () => void;
  onToggleAllPosition: () => void;
  onToggleAllSpecialistField: () => void;
  onToggleAllCategory: () => void;
  onMetricChange: (value: string) => void;
  onMetricMinChange: (value: string) => void;
  onMetricMaxChange: (value: string) => void;
  onApplyDateRange: (key: DateFilterKey, nextRange?: DateRange) => void;
  onApplyDatePreset: (key: DateFilterKey, preset: DatePresetKey) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function DoctorsFilterPanel({
  draftFilters,
  draftDateRange,
  isApprovalStatusDropdownOpen,
  isPositionDropdownOpen,
  isSpecialistFieldDropdownOpen,
  isCategoryDropdownOpen,
  isDatePickerOpen,
  approvalStatusDropdownRef,
  positionDropdownRef,
  specialistFieldDropdownRef,
  categoryDropdownRef,
  datePickerRef,
  categoryOptions,
  searchInput,
  onSearchChange,
  onToggleApprovalStatusDropdown,
  onTogglePositionDropdown,
  onToggleSpecialistFieldDropdown,
  onToggleCategoryDropdown,
  onToggleDatePicker,
  onToggleApprovalStatus,
  onTogglePosition,
  onToggleSpecialistField,
  onToggleCategory,
  onToggleAllApprovalStatus,
  onToggleAllPosition,
  onToggleAllSpecialistField,
  onToggleAllCategory,
  onMetricChange,
  onMetricMinChange,
  onMetricMaxChange,
  onApplyDateRange,
  onApplyDatePreset,
  onApplyFilters,
  onResetFilters,
}: DoctorsFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";
  const metricMin = Number(draftFilters.metricMin);
  const metricMax = Number(draftFilters.metricMax);
  const isMetricRangeInvalid = draftFilters.metricMin !== "" && draftFilters.metricMax !== "" && metricMax < metricMin;

  return (
    <ListFilterPanel>
      <div className="staff-list-filter-layout staff-list-filter-layout-content">
        <div role="group" aria-label="목록 필터" className="staff-list-filter-fields staff-list-filter-fields-content">
          <div className="staff-content-filter-period staff-filter-row">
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
          <div className="staff-content-filter-category staff-filter-row">
            <span className={inlineLabelClass}>전문의</span>
            <CheckboxFilterDropdown
              label="전문의"
              hideLabel
              containerRef={specialistFieldDropdownRef}
              selectedValues={draftFilters.specialistFields}
              options={[...DOCTOR_SPECIALIST_FIELD_OPTIONS]}
              isOpen={isSpecialistFieldDropdownOpen}
              onToggleOpen={onToggleSpecialistFieldDropdown}
              onToggleValue={onToggleSpecialistField}
              onToggleAll={onToggleAllSpecialistField}
              selectionDisplay="count"
            />
          </div>
          <div className="staff-content-filter-visibility staff-filter-row">
            <span className={inlineLabelClass}>진료분야</span>
            <CheckboxFilterDropdown
              label="진료분야"
              hideLabel
              containerRef={categoryDropdownRef}
              selectedValues={draftFilters.categoryIds}
              options={categoryOptions}
              isOpen={isCategoryDropdownOpen}
              onToggleOpen={onToggleCategoryDropdown}
              onToggleValue={onToggleCategory}
              onToggleAll={onToggleAllCategory}
              selectionDisplay="count"
            />
          </div>
          <div className="staff-content-filter-secondary staff-filter-row">
            <span className={inlineLabelClass}>직책</span>
            <CheckboxFilterDropdown
              label="직책"
              hideLabel
              containerRef={positionDropdownRef}
              selectedValues={draftFilters.positions}
              options={DOCTOR_POSITION_OPTIONS}
              isOpen={isPositionDropdownOpen}
              onToggleOpen={onTogglePositionDropdown}
              onToggleValue={onTogglePosition}
              onToggleAll={onToggleAllPosition}
              selectionDisplay="count"
            />
          </div>
          <div className="staff-content-filter-status staff-filter-row">
            <span className={inlineLabelClass}>검수상태</span>
            <CheckboxFilterDropdown
              label="검수상태"
              hideLabel
              containerRef={approvalStatusDropdownRef}
              selectedValues={draftFilters.approvalStatuses}
              options={DOCTOR_APPROVAL_STATUS_OPTIONS}
              isOpen={isApprovalStatusDropdownOpen}
              onToggleOpen={onToggleApprovalStatusDropdown}
              onToggleValue={onToggleApprovalStatus}
              onToggleAll={onToggleAllApprovalStatus}
              selectionDisplay="count"
            />
          </div>
          <div className="staff-content-filter-metric staff-filter-row">
            <span className={inlineLabelClass}>지표</span>
            <div className="grid min-w-0 flex-1 grid-cols-[minmax(7rem,0.9fr)_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
              <div className="min-w-0">
                <Select
                  value={draftFilters.metric}
                  options={[...DOCTOR_METRIC_OPTIONS]}
                  showPlaceholderOption={false}
                  onChange={onMetricChange}
                  className=""
                />
              </div>
              <div className="min-w-0">
                <InputField
                  type="number"
                  min="0"
                  value={draftFilters.metricMin}
                  onChange={(event) => onMetricMinChange(event.target.value.replace(/\D/g, ""))}
                  placeholder="1"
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
                  onChange={(event) => onMetricMaxChange(event.target.value.replace(/\D/g, ""))}
                  placeholder="500"
                  className="bg-white"
                  error={isMetricRangeInvalid}
                />
              </div>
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
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (isMetricRangeInvalid) return;
                    onApplyFilters();
                  }
                }}
                placeholder="DID, 병의원, 의료진, 면허번호 검색"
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
            <Can permission="beaulab.doctor.create">
              <Link href="/hospital-manage/doctors/new">
                <Button type="button" variant="brand" size="filter">
                  <SquarePlus className="size-5" />
                  <span>의료진 등록</span>
                </Button>
              </Link>
            </Can>
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
