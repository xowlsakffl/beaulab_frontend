"use client";
import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import { Button, CheckboxFilterDropdown, DateRangeFilterDropdown, Select, SquarePlus } from "@beaulab/ui-admin";
import { STAFF_ROLES, STAFF_STATUSES, type StaffQuery } from "@/lib/account-staff/types";
import {
  buildFilterDateState,
  buildPresetDateRange,
  mapDateRange,
  STANDARD_DATE_PRESET_OPTIONS,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";

function MultiFilter({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <CheckboxFilterDropdown
      label={label}
      hideLabel
      containerRef={ref}
      selectedValues={value}
      options={options}
      isOpen={open}
      onToggleOpen={() => setOpen((v) => !v)}
      onToggleValue={(v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}
      onToggleAll={() => onChange(value.length === options.length ? [] : options.map((o) => o.value))}
      selectionDisplay="count"
    />
  );
}
export function StaffFilters({
  value,
  onChange,
  onSearch,
  onReset,
  onCreate,
}: {
  value: StaffQuery;
  onChange: (v: StaffQuery) => void;
  onSearch: () => void;
  onReset: () => void;
  onCreate?: () => void;
}) {
  const [dateOpen, setDateOpen] = React.useState(false);
  const date = buildFilterDateState(value.date_from, value.date_to);
  const change = (patch: Partial<StaffQuery>) => onChange({ ...value, ...patch });
  return (
    <ListFilterPanel>
      <div className="staff-list-filter-layout" style={{ "--list-search-width": "520px" } as React.CSSProperties}>
        <div
          role="group"
          aria-label="목록 필터"
          className="staff-list-filter-fields"
          style={{ display: "flex", flexWrap: "wrap" }}
        >
          <div className="staff-filter-row" style={{ flex: "0 0 374px" }}>
            <span className="staff-filter-inline-label">기간</span>
            <div className="grid min-w-0 flex-1 grid-cols-[104px_minmax(0,1fr)] gap-2">
              <Select
                value={value.date_field}
                options={[
                  { value: "created_at", label: "등록일" },
                  { value: "updated_at", label: "최근 수정일" },
                ]}
                onChange={(v) => change({ date_field: v })}
              />
              <DateRangeFilterDropdown
                label="기간"
                hideLabel
                value={date.label}
                selected={date.range}
                isOpen={dateOpen}
                onToggleOpen={() => setDateOpen((v) => !v)}
                onSelect={(range) => {
                  const next = mapDateRange(range);
                  change({ date_from: next.startDate, date_to: next.endDate || next.startDate });
                }}
                onReset={() => change({ date_from: "", date_to: "" })}
                onConfirm={() => setDateOpen(false)}
                presetOptions={STANDARD_DATE_PRESET_OPTIONS}
                onPresetSelect={(key) => {
                  const next = mapDateRange(buildPresetDateRange(key as StandardDatePresetKey));
                  change({ date_from: next.startDate, date_to: next.endDate });
                  setDateOpen(false);
                }}
              />
            </div>
          </div>
          <div className="staff-filter-row" style={{ flex: "0 0 140px" }}>
            <span className="staff-filter-inline-label">역할</span>
            <div className="min-w-0 flex-1">
              <MultiFilter
                label="역할"
                options={STAFF_ROLES}
                value={value.roles}
                onChange={(roles) => change({ roles })}
              />
            </div>
          </div>
          <div className="staff-filter-row" style={{ flex: "0 0 164px" }}>
            <span className="staff-filter-inline-label">계정상태</span>
            <div className="min-w-0 flex-1">
              <MultiFilter
                label="계정상태"
                options={STAFF_STATUSES}
                value={value.statuses}
                onChange={(statuses) => change({ statuses })}
              />
            </div>
          </div>
        </div>
        <div className="staff-list-filter-search">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="sr-only">검색</span>
            <div className="min-w-0 flex-1">
              <ListSearchInput
                aria-label="직원 검색"
                className="bg-white"
                value={value.search}
                onChange={(e) => change({ search: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSearch();
                }}
                placeholder="직원 ID, 이름, 부서, 직급, 전화번호, 이메일"
              />
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <ListSearchButton variant="brand" size="filter" onClick={onSearch} />
            <ListResetButton variant="brandOutline" size="filter" onClick={onReset} />
            {onCreate && (
              <Button variant="brand" size="filter" onClick={onCreate}>
                <SquarePlus className="size-5" />
                직원 등록
              </Button>
            )}
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
