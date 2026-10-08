"use client";
import React from "react";
import {
  Button,
  Card,
  CheckboxFilterDropdown,
  DateRangeFilterDropdown,
  InputField,
  Select,
  SquarePlus,
} from "@beaulab/ui-admin";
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
    <Card className="min-w-0 space-y-3 rounded-xl p-3">
      <div className="grid min-w-0 gap-x-4 gap-y-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr]">
        <div className="staff-filter-row">
          <span className="staff-filter-inline-label">기간</span>
          <div className="grid min-w-0 flex-1 grid-cols-[120px_minmax(0,1fr)] gap-2">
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
              placeholder="전체"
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
        <div className="staff-filter-row">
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
        <div className="staff-filter-row">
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
      <div className="flex min-w-0 flex-col gap-3 py-1.5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="staff-filter-inline-label">검색</span>
          <div className="min-w-0 flex-1">
            <InputField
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
          <Button variant="brand" size="filter" onClick={onSearch}>
            검색
          </Button>
          <Button variant="brandOutline" size="filter" onClick={onReset}>
            검색 초기화
          </Button>
          {onCreate && (
            <Button variant="brand" size="filter" onClick={onCreate}>
              <SquarePlus className="size-5" />
              직원 등록
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
