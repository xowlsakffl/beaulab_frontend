"use client";

import React from "react";
import { Button, Card, CheckboxFilterDropdown, DateRangeFilterDropdown, InputField } from "@beaulab/ui-admin";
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
    <Card className="min-w-0 rounded-xl p-3">
      {departments.error && (
        <p role="alert" className="mb-3 text-sm text-error-500">
          {departments.error}
        </p>
      )}
      <form
        className="grid min-w-0 gap-x-4 gap-y-3 md:grid-cols-2 xl:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          setOpen(null);
          onSearch();
        }}
      >
        <div className="staff-filter-row">
          <span className="staff-filter-inline-label">허용일</span>
          <DateRangeFilterDropdown
            label="허용일"
            hideLabel
            containerRef={dateRef}
            value={date.label}
            placeholder="전체"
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
              />
            </div>
          </div>
        ))}
        <div className="col-span-full flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="staff-filter-row flex-1">
            <label htmlFor="video-consent-search" className="staff-filter-inline-label">
              검색
            </label>
            <div className="min-w-0 flex-1">
              <InputField
                id="video-consent-search"
                value={filters.q}
                maxLength={100}
                onChange={(event) => onChange({ ...filters, q: event.target.value })}
                placeholder="HID, 병의원명 검색"
              />
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2">
            <Button type="submit" variant="brand" size="filter">
              검색
            </Button>
            <Button
              type="button"
              variant="brandOutline"
              size="filter"
              onClick={() => {
                setOpen(null);
                onReset();
              }}
            >
              검색 초기화
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
