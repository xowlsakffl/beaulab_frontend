"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import { Button, DateRangeFilterDropdown, CheckboxFilterDropdown, SquarePlus } from "@beaulab/ui-admin";
import {
  buildFilterDateState,
  buildPresetDateRange,
  mapDateRange,
  STANDARD_DATE_PRESET_OPTIONS,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import { CONNECTIONS, type BannerFilters } from "@/lib/banner-exposure/types";

export function BannerFilterPanel({
  filters,
  onChange,
  onSearch,
  onReset,
  registration,
}: {
  filters: BannerFilters;
  onChange: (value: BannerFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  registration?: { label: string; disabled: boolean; onClick: () => void };
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const [typeOpen, setTypeOpen] = React.useState(false);
  const typeRef = React.useRef<HTMLDivElement>(null);
  const selected = filters.connection_type.split(",").filter(Boolean);
  const date = buildFilterDateState(filters.start_date, filters.end_date);
  React.useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
      if (!typeRef.current?.contains(event.target as Node)) setTypeOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <ListFilterPanel>
      <form
        className="staff-list-filter-layout [--list-search-width:580px]"
        onSubmit={(event) => {
          event.preventDefault();
          setOpen(false);
          setTypeOpen(false);
          onSearch();
        }}
      >
        <div
          role="group"
          aria-label="목록 필터"
          className="staff-list-filter-fields"
          style={{ display: "flex", flexWrap: "wrap" }}
        >
          <div className="staff-filter-row" style={{ flex: "0 0 280px" }}>
            <span className="staff-filter-inline-label">게시기간</span>
            <DateRangeFilterDropdown
              label="게시기간"
              hideLabel
              containerRef={ref}
              value={date.label}
              selected={date.range}
              isOpen={open}
              presetOptions={STANDARD_DATE_PRESET_OPTIONS}
              onToggleOpen={() => {
                setTypeOpen(false);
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
          <div className="staff-filter-row" style={{ flex: "0 0 180px" }}>
            <span className="staff-filter-inline-label">연결유형</span>
            <div className="min-w-0 flex-1">
              <CheckboxFilterDropdown
                label="연결유형"
                hideLabel
                containerRef={typeRef}
                selectedValues={selected}
                options={CONNECTIONS}
                isOpen={typeOpen}
                onToggleOpen={() => {
                  setOpen(false);
                  setTypeOpen(!typeOpen);
                }}
                onToggleValue={(value) =>
                  onChange({
                    ...filters,
                    connection_type: (selected.includes(value)
                      ? selected.filter((item) => item !== value)
                      : [...selected, value]
                    ).join(","),
                  })
                }
                onToggleAll={() =>
                  onChange({
                    ...filters,
                    connection_type:
                      selected.length === CONNECTIONS.length ? "" : CONNECTIONS.map((item) => item.value).join(","),
                  })
                }
                selectionDisplay="count"
              />
            </div>
          </div>
        </div>
        <div className="staff-list-filter-search">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label htmlFor="banner-search" className="sr-only">
              검색
            </label>
            <div className="min-w-0 flex-1">
              <ListSearchInput
                id="banner-search"
                value={filters.q}
                maxLength={100}
                placeholder="ID, 배너, 연결 대상, 담당자 검색"
                onChange={(event) => onChange({ ...filters, q: event.target.value })}
              />
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <ListSearchButton type="submit" variant="brand" size="filter" />
            <ListResetButton
              type="button"
              variant="brandOutline"
              size="filter"
              onClick={() => {
                setOpen(false);
                setTypeOpen(false);
                onReset();
              }}
            />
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
    </ListFilterPanel>
  );
}
