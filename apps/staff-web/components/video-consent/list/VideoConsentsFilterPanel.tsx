"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import { CheckboxFilterDropdown, DateRangeFilterDropdown } from "@beaulab/ui-admin";
import type { DateRange } from "react-day-picker";
import {
  buildFilterDateState,
  buildPresetDateRange,
  mapDateRange,
  STANDARD_DATE_PRESET_OPTIONS,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import { HOSPITAL_STATUS_OPTIONS } from "@/lib/hospital/list";
import { useHospitalDepartments } from "@/hooks/hospital/useHospitalDepartments";
import type { VideoConsentFilters } from "@/lib/video-consent/list";

type Props = {
  filters: VideoConsentFilters;
  onChange: (filters: VideoConsentFilters) => void;
  onSearch: () => void;
  onReset: () => void;
};

export function VideoConsentsFilterPanel({ filters, onChange, onSearch, onReset }: Props) {
  const departments = useHospitalDepartments();
  const [open, setOpen] = React.useState<"date" | "departments" | "statuses" | null>(null);
  const dateRef = React.useRef<HTMLDivElement | null>(null);
  const departmentRef = React.useRef<HTMLDivElement | null>(null);
  const statusRef = React.useRef<HTMLDivElement | null>(null);
  const date = buildFilterDateState(filters.start_date, filters.end_date);

  React.useEffect(() => {
    const close = (event: MouseEvent) => {
      if (![dateRef, departmentRef, statusRef].some((ref) => ref.current?.contains(event.target as Node))) {
        setOpen(null);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const setRange = (range?: DateRange) => {
    const next = mapDateRange(range);
    onChange({ ...filters, start_date: next.startDate, end_date: next.endDate });
  };

  return (
    <ListFilterPanel>
      <form
        className="staff-list-filter-layout staff-list-filter-layout-consents"
        onSubmit={(event) => {
          event.preventDefault();
          setOpen(null);
          onSearch();
        }}
      >
        <div role="group" aria-label="목록 필터" className="staff-list-filter-fields staff-list-filter-fields-consents">
          <div className="staff-filter-row">
            <span className="staff-filter-inline-label">허용일</span>
            <DateRangeFilterDropdown
              label="허용일"
              hideLabel
              containerRef={dateRef}
              value={date.label}
              selected={date.range}
              isOpen={open === "date"}
              presetOptions={STANDARD_DATE_PRESET_OPTIONS}
              onToggleOpen={() => setOpen(open === "date" ? null : "date")}
              onSelect={setRange}
              onPresetSelect={(key) => {
                setRange(buildPresetDateRange(key as StandardDatePresetKey));
                setOpen(null);
              }}
              onReset={() => {
                setRange(undefined);
                setOpen(null);
              }}
              onConfirm={() => setOpen(null)}
            />
          </div>
          {(
            [
              { key: "departments", label: "분과", options: departments.allOptions, ref: departmentRef },
              { key: "statuses", label: "병의원상태", options: HOSPITAL_STATUS_OPTIONS, ref: statusRef },
            ] as const
          ).map(({ key, label, options, ref }) => (
            <div key={key} className="staff-filter-row">
              <span className="staff-filter-inline-label">{label}</span>
              <div className="min-w-0 flex-1">
                <CheckboxFilterDropdown
                  label={label}
                  hideLabel
                  containerRef={ref}
                  options={options}
                  selectedValues={filters[key]}
                  isOpen={open === key}
                  onToggleOpen={() => setOpen(open === key ? null : key)}
                  onToggleValue={(value) =>
                    onChange({
                      ...filters,
                      [key]: filters[key].includes(value)
                        ? filters[key].filter((item) => item !== value)
                        : [...filters[key], value],
                    })
                  }
                  onToggleAll={() =>
                    onChange({
                      ...filters,
                      [key]: filters[key].length === options.length ? [] : options.map((option) => option.value),
                    })
                  }
                  selectionDisplay="count"
                />
              </div>
            </div>
          ))}

          <div className="staff-list-filter-error" role="alert">
            {departments.error && (
              <p role="alert" className="text-xs text-error-500">
                {departments.error}
              </p>
            )}
          </div>
        </div>
        <div className="staff-list-filter-search">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label htmlFor="video-consent-search" className="sr-only">
              검색
            </label>
            <div className="min-w-0 flex-1">
              <ListSearchInput
                id="video-consent-search"
                value={filters.q}
                maxLength={100}
                onChange={(event) => onChange({ ...filters, q: event.target.value })}
                placeholder="HID, 병의원명 검색"
              />
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2">
            <ListSearchButton type="submit" variant="brand" size="filter" />
            <ListResetButton
              type="button"
              variant="brandOutline"
              size="filter"
              onClick={() => {
                setOpen(null);
                onReset();
              }}
            />
          </div>
        </div>
      </form>
    </ListFilterPanel>
  );
}
