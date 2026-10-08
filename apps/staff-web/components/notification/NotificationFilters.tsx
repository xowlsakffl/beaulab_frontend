"use client";

import React from "react";
import { Button, DateRangeFilterDropdown, RotateCcw, Search, Select } from "@beaulab/ui-admin";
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
  onApply,
  onReset,
}: {
  draft: NotificationQuery;
  types: NotificationType[];
  onChange: (query: NotificationQuery) => void;
  onApply: () => void;
  onReset: () => void;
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
    <form
      className="space-y-2 border-b border-gray-200 pb-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!invalidRange) onApply();
      }}
    >
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-80 max-w-full">
          <DateRangeFilterDropdown
            label="수신 기간"
            value={date.label}
            placeholder="전체 기간"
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
        <div className="w-60 max-w-full">
          <label htmlFor="notification-type" className="mb-1 block text-xs font-medium text-gray-500">
            알림 유형
          </label>
          <Select
            id="notification-type"
            options={options}
            value={draft.type}
            showPlaceholderOption={false}
            onChange={(type) => onChange({ ...draft, type })}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" variant="brand" disabled={invalidRange}>
            <Search />
            조회
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDateOpen(false);
              onReset();
            }}
          >
            <RotateCcw />
            초기화
          </Button>
        </div>
      </div>
      {invalidRange && (
        <p role="alert" className="text-sm text-error-500">
          시작일은 종료일보다 늦을 수 없습니다.
        </p>
      )}
    </form>
  );
}
