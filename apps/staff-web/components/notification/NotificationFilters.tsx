"use client";

import React from "react";
import { DateRangeFilterDropdown, SingleCheckboxFilterDropdown } from "@beaulab/ui-admin";
import { ListFilterPanel, ListResetButton } from "@/components/common/ListBoard";
import {
  buildFilterDateState,
  buildPresetDateRange,
  mapDateRange,
  STANDARD_DATE_PRESET_OPTIONS,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import type { NotificationQuery, NotificationType } from "@/lib/notification/types";

export function NotificationFilters({
  draft,
  types,
  onChange,
  onReset,
  actions,
}: {
  draft: NotificationQuery;
  types: NotificationType[];
  onChange: (query: NotificationQuery) => void;
  onReset: () => void;
  actions?: React.ReactNode;
}) {
  const [dateOpen, setDateOpen] = React.useState(false);
  const dateTrigger = React.useRef<HTMLDivElement>(null);
  const date = buildFilterDateState(draft.from, draft.to);
  const invalidRange = Boolean(draft.from && draft.to && draft.from > draft.to);
  React.useEffect(() => {
    if (!dateOpen) return;
    const close = (event: MouseEvent) => {
      if (!dateTrigger.current?.contains(event.target as Node)) setDateOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDateOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [dateOpen]);
  const options = [
    { value: "", label: "전체 유형" },
    ...types.map((type) => ({ value: type.type, label: type.label })),
  ];
  if (draft.type && !types.some((type) => type.type === draft.type))
    options.push({ value: draft.type, label: "선택한 유형" });

  return (
    <ListFilterPanel>
      <div className="flex flex-wrap items-center justify-between gap-4 py-4">
        <div role="group" aria-label="목록 필터" className="flex min-w-0 flex-wrap items-center gap-4">
          <div className="staff-filter-row w-[300px] max-w-full">
            <span className="staff-filter-inline-label">수신 기간</span>
            <DateRangeFilterDropdown
              label="수신 기간"
              hideLabel
              value={date.label}
              selected={date.range}
              isOpen={dateOpen}
              onToggleOpen={() => setDateOpen((open) => !open)}
              containerRef={dateTrigger}
              presetOptions={STANDARD_DATE_PRESET_OPTIONS}
              error={invalidRange}
              onSelect={(range) => {
                const value = mapDateRange(range);
                onChange({ ...draft, from: value.startDate, to: value.endDate });
              }}
              onReset={() => onChange({ ...draft, from: "", to: "" })}
              onConfirm={() => setDateOpen(false)}
              onPresetSelect={(key) => {
                const value = mapDateRange(buildPresetDateRange(key as StandardDatePresetKey));
                onChange({ ...draft, from: value.startDate, to: value.endDate });
                setDateOpen(false);
              }}
            />
          </div>
          <div className="staff-filter-row w-[240px] max-w-full">
            <span className="staff-filter-inline-label">알림 유형</span>
            <SingleCheckboxFilterDropdown
              label="알림 유형"
              hideLabel
              options={options}
              value={draft.type}
              onChange={(type) => onChange({ ...draft, type })}
            />
          </div>

          <ListResetButton
            aria-label="필터 초기화"
            title="필터 초기화"
            onClick={() => {
              setDateOpen(false);
              onReset();
            }}
          />
          <div className="w-full empty:hidden" role="alert">
            {invalidRange && (
              <p role="alert" className="text-xs text-error-500">
                시작일은 종료일보다 늦을 수 없습니다.
              </p>
            )}
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>
      </div>
    </ListFilterPanel>
  );
}
