"use client";

import React from "react";
import { Button, Card, DateRangeFilterDropdown, InputField, SquarePlus } from "@beaulab/ui-admin";
import {
  buildFilterDateState,
  buildPresetDateRange,
  mapDateRange,
  STANDARD_DATE_PRESET_OPTIONS,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
export type ExposureFilters = { q: string; start_date: string; end_date: string };

export function ExposureFilterPanel({
  filters,
  onChange,
  onSearch,
  onReset,
  registration,
  searchId,
  searchPlaceholder,
}: {
  searchId: string;
  searchPlaceholder: string;
  filters: ExposureFilters;
  onChange: (value: ExposureFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  registration?: { label: string; disabled: boolean; onClick: () => void };
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const date = buildFilterDateState(filters.start_date, filters.end_date);
  React.useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <Card className="min-w-0 rounded-xl p-3">
      <form
        className="grid min-w-0 gap-x-4 gap-y-3 md:grid-cols-2 xl:grid-cols-[minmax(270px,1fr)_minmax(0,3fr)]"
        onSubmit={(event) => {
          event.preventDefault();
          setOpen(false);
          onSearch();
        }}
      >
        <div className="staff-filter-row">
          <span className="staff-filter-inline-label">기간</span>
          <DateRangeFilterDropdown
            label="게시기간"
            hideLabel
            containerRef={ref}
            value={date.label}
            selected={date.range}
            placeholder="전체"
            isOpen={open}
            presetOptions={STANDARD_DATE_PRESET_OPTIONS}
            onToggleOpen={() => {
              setOpen(!open);
            }}
            onSelect={(range) => {
              const next = mapDateRange(range);
              onChange({ ...filters, start_date: next.startDate, end_date: next.endDate });
            }}
            onPresetSelect={(key) => {
              const next = mapDateRange(buildPresetDateRange(key as StandardDatePresetKey));
              onChange({ ...filters, start_date: next.startDate, end_date: next.endDate });
              setOpen(false);
            }}
            onReset={() => {
              onChange({ ...filters, start_date: "", end_date: "" });
              setOpen(false);
            }}
            onConfirm={() => setOpen(false)}
          />
        </div>
        <div className="col-span-full flex min-w-0 flex-col gap-3 xl:col-span-1 sm:flex-row sm:items-center">
          <div className="staff-filter-row flex-1">
            <label htmlFor={searchId} className="staff-filter-inline-label xl:w-12">
              검색
            </label>
            <div className="min-w-0 flex-1">
              <InputField
                id={searchId}
                value={filters.q}
                maxLength={100}
                placeholder={searchPlaceholder}
                onChange={(event) => onChange({ ...filters, q: event.target.value })}
              />
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <Button type="submit" variant="brand" size="filter">
              검색
            </Button>
            <Button
              type="button"
              variant="brandOutline"
              size="filter"
              onClick={() => {
                setOpen(false);
                onReset();
              }}
            >
              검색 초기화
            </Button>
            {registration ? (
              <Button
                type="button"
                variant="brand"
                size="filter"
                disabled={registration.disabled}
                onClick={registration.onClick}
              >
                <SquarePlus className="size-5" />
                {registration.label}
              </Button>
            ) : null}
          </div>
        </div>
      </form>
    </Card>
  );
}
