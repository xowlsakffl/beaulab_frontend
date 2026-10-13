"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import type { DateRange } from "react-day-picker";
import { DateRangeFilterDropdown, InputField, SingleCheckboxFilterDropdown } from "@beaulab/ui-admin";

import {
  HOSPITAL_EVENT_REAL_MODEL_DB_DATE_PRESET_OPTIONS,
  HOSPITAL_EVENT_REAL_MODEL_DB_GENDER_OPTIONS,
  HOSPITAL_EVENT_REAL_MODEL_DB_STATUS_OPTIONS,
  type HospitalEventRealModelDBDatePresetKey,
  type HospitalEventRealModelDBFilters,
} from "@/lib/hospital-event-real-model-db/list";

type HospitalEventRealModelDBsFilterPanelProps = {
  searchInput: string;
  draftFilters: HospitalEventRealModelDBFilters;
  draftDateRange?: DateRange;
  isDatePickerOpen: boolean;
  datePickerRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onToggleDatePicker: () => void;
  onApplyDateRange: (nextRange?: DateRange) => void;
  onApplyDatePreset: (preset: HospitalEventRealModelDBDatePresetKey) => void;
  onBirthYearMinChange: (value: string) => void;
  onBirthYearMaxChange: (value: string) => void;
  onGenderChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function HospitalEventRealModelDBsFilterPanel({
  searchInput,
  draftFilters,
  draftDateRange,
  isDatePickerOpen,
  datePickerRef,
  onSearchChange,
  onToggleDatePicker,
  onApplyDateRange,
  onApplyDatePreset,
  onBirthYearMinChange,
  onBirthYearMaxChange,
  onGenderChange,
  onStatusChange,
  onApplyFilters,
  onResetFilters,
}: HospitalEventRealModelDBsFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";
  const isBirthYearRangeInvalid =
    draftFilters.birthYearMin !== "" &&
    draftFilters.birthYearMax !== "" &&
    Number(draftFilters.birthYearMax) < Number(draftFilters.birthYearMin);

  const handleEnterToSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;

    event.preventDefault();
    if (isBirthYearRangeInvalid) return;
    onApplyFilters();
  };

  return (
    <ListFilterPanel>
      <div className="space-y-3">
        <div className="staff-list-filter-layout staff-list-filter-layout-applications">
          <div
            role="group"
            aria-label="목록 필터"
            className="staff-list-filter-fields staff-list-filter-fields-applications"
          >
            <div className="staff-filter-row">
              <span className={inlineLabelClass}>신청일</span>
              <div className="min-w-0 flex-1">
                <DateRangeFilterDropdown
                  label="신청일"
                  hideLabel
                  containerRef={datePickerRef}
                  value={draftFilters.dateRange}
                  selected={draftDateRange}
                  isOpen={isDatePickerOpen}
                  presetOptions={HOSPITAL_EVENT_REAL_MODEL_DB_DATE_PRESET_OPTIONS}
                  onToggleOpen={onToggleDatePicker}
                  onSelect={onApplyDateRange}
                  onPresetSelect={(presetKey) => onApplyDatePreset(presetKey as HospitalEventRealModelDBDatePresetKey)}
                  onReset={() => {
                    onApplyDateRange(undefined);
                    onToggleDatePicker();
                  }}
                  onConfirm={onToggleDatePicker}
                />
              </div>
            </div>
            <div className="staff-filter-row">
              <span className={inlineLabelClass}>성별</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="성별"
                  hideLabel
                  value={draftFilters.gender}
                  options={HOSPITAL_EVENT_REAL_MODEL_DB_GENDER_OPTIONS}
                  onChange={onGenderChange}
                />
              </div>
            </div>
            <div className="staff-filter-row">
              <span className={inlineLabelClass}>승인상태</span>
              <div className="min-w-0 flex-1">
                <SingleCheckboxFilterDropdown
                  label="승인상태"
                  hideLabel
                  value={draftFilters.status}
                  options={HOSPITAL_EVENT_REAL_MODEL_DB_STATUS_OPTIONS}
                  onChange={onStatusChange}
                />
              </div>
            </div>
            <div className="staff-filter-row" role="group" aria-label="출생연도">
              <span className={inlineLabelClass}>출생연도</span>
              <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                <InputField
                  aria-label="출생연도 시작"
                  inputMode="numeric"
                  value={draftFilters.birthYearMin}
                  onChange={(event) => onBirthYearMinChange(event.target.value.replace(/\D/g, "").slice(0, 4))}
                  onKeyDown={handleEnterToSearch}
                  placeholder="1990"
                  className="w-full bg-white"
                  error={isBirthYearRangeInvalid}
                />
                <span className="shrink-0 text-sm text-gray-400">~</span>
                <InputField
                  aria-label="출생연도 종료"
                  inputMode="numeric"
                  value={draftFilters.birthYearMax}
                  onChange={(event) => onBirthYearMaxChange(event.target.value.replace(/\D/g, "").slice(0, 4))}
                  onKeyDown={handleEnterToSearch}
                  placeholder="2000"
                  className="w-full bg-white"
                  error={isBirthYearRangeInvalid}
                />
              </div>
            </div>

            <div className="staff-list-filter-error" role="alert">
              {isBirthYearRangeInvalid ? (
                <p className="text-xs text-error-500">출생연도 최대값은 최소값 이상이어야 합니다.</p>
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
                  placeholder="RDID, 병의원, 이벤트, 이름을 입력해주세요"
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
                disabled={isBirthYearRangeInvalid}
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
