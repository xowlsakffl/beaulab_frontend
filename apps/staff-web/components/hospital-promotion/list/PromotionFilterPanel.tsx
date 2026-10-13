"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import { Button, CheckboxFilterDropdown, DateRangeFilterDropdown, SquarePlus } from "@beaulab/ui-admin";
import type { DateRange } from "react-day-picker";
import { Can } from "@/components/common/guard";
import {
  buildFilterDateState,
  buildPresetDateRange,
  mapDateRange,
  STANDARD_DATE_PRESET_OPTIONS,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import type { PromotionFilters } from "@/lib/hospital-promotion/list";
import { PROMOTION_PERMISSIONS } from "@/lib/hospital-promotion/types";
import { PROMOTION_STATUS_OPTIONS } from "@/lib/hospital-promotion/options";

type Props = {
  filters: PromotionFilters;
  onChange: (filters: PromotionFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  onCreate?: () => void;
};

export function PromotionFilterPanel({ filters, onChange, onSearch, onReset, onCreate }: Props) {
  const [dateOpen, setDateOpen] = React.useState(false);
  const dateRef = React.useRef<HTMLDivElement | null>(null);
  const [statusOpen, setStatusOpen] = React.useState(false);
  const statusRef = React.useRef<HTMLDivElement | null>(null);
  const date = buildFilterDateState(filters.start_date, filters.end_date);

  React.useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!dateRef.current?.contains(event.target as Node)) setDateOpen(false);
      if (!statusRef.current?.contains(event.target as Node)) setStatusOpen(false);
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
        className="staff-list-filter-layout"
        onSubmit={(event) => {
          event.preventDefault();
          setDateOpen(false);
          setStatusOpen(false);
          onSearch();
        }}
      >
        <div role="group" aria-label="목록 필터" className="staff-list-filter-fields">
          <div className="staff-filter-wide staff-filter-row w-[300px] max-w-full">
            <span className="staff-filter-inline-label">기간</span>
            <DateRangeFilterDropdown
              label="게시기간"
              hideLabel
              containerRef={dateRef}
              value={date.label}
              selected={date.range}
              isOpen={dateOpen}
              presetOptions={STANDARD_DATE_PRESET_OPTIONS}
              onToggleOpen={() => {
                setStatusOpen(false);
                setDateOpen((open) => !open);
              }}
              onSelect={setRange}
              onPresetSelect={(key) => {
                setRange(buildPresetDateRange(key as StandardDatePresetKey));
                setDateOpen(false);
              }}
              onReset={() => {
                setRange(undefined);
                setDateOpen(false);
              }}
              onConfirm={() => setDateOpen(false)}
            />
          </div>
          <div className="staff-filter-row w-[200px] max-w-full">
            <span className="staff-filter-inline-label">공개여부</span>
            <div className="min-w-0 flex-1">
              <CheckboxFilterDropdown
                label="공개여부"
                hideLabel
                containerRef={statusRef}
                selectedValues={filters.statuses}
                options={PROMOTION_STATUS_OPTIONS}
                isOpen={statusOpen}
                onToggleOpen={() => {
                  setDateOpen(false);
                  setStatusOpen((open) => !open);
                }}
                onToggleValue={(value) => {
                  const status = PROMOTION_STATUS_OPTIONS.find((option) => option.value === value)?.value;
                  if (!status) return;
                  onChange({
                    ...filters,
                    statuses: filters.statuses.includes(status)
                      ? filters.statuses.filter((item) => item !== status)
                      : [...filters.statuses, status],
                  });
                }}
                onToggleAll={() =>
                  onChange({
                    ...filters,
                    statuses:
                      filters.statuses.length === PROMOTION_STATUS_OPTIONS.length
                        ? []
                        : PROMOTION_STATUS_OPTIONS.map((option) => option.value),
                  })
                }
                selectionDisplay="count"
              />
            </div>
          </div>
        </div>
        <div className="staff-list-filter-search">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label htmlFor="promotion-search" className="sr-only">
              검색
            </label>
            <div className="min-w-0 flex-1">
              <ListSearchInput
                id="promotion-search"
                value={filters.q}
                maxLength={100}
                onChange={(event) => onChange({ ...filters, q: event.target.value })}
                placeholder="ID, 프로모션, 담당자 검색"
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
                setDateOpen(false);
                setStatusOpen(false);
                onReset();
              }}
            />
            {onCreate ? (
              <Can permission={PROMOTION_PERMISSIONS.create}>
                <Button type="button" variant="brand" size="filter" onClick={onCreate}>
                  <SquarePlus className="size-5" />
                  프로모션 등록
                </Button>
              </Can>
            ) : null}
          </div>
        </div>
      </form>
    </ListFilterPanel>
  );
}
