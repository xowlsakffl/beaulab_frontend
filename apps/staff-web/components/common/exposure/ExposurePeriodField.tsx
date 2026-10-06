"use client";

import React from "react";
import type { DateRange } from "react-day-picker";
import { DateRangeFilterDropdown, InputField } from "@beaulab/ui-admin";
import { formatLocalDate, parseDateParam } from "@/lib/common/date-range-filter";
import { dateInput } from "@/lib/common/exposure";

function earliestStart() {
  return dateInput(new Date(Math.ceil(Date.now() / 60000) * 60000).toISOString());
}

export function ExposurePeriodField({
  start,
  end,
  disabled,
  onChange,
  originalStart,
  error,
}: {
  start: string;
  end: string;
  disabled: boolean;
  onChange: (start: string, end: string) => void;
  originalStart?: string;
  error?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<DateRange | undefined>();
  const [minimum, setMinimum] = React.useState(earliestStart);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const timer = window.setInterval(() => setMinimum(earliestStart()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const commit = React.useCallback(() => {
    let nextStart = draft?.from ? `${formatLocalDate(draft.from)}T${start.slice(11) || "00:00"}` : "";
    const min = earliestStart();
    if (nextStart && nextStart !== originalStart && nextStart < min) {
      nextStart = dateInput(new Date(Date.now() + 5 * 60000).toISOString());
    }
    onChange(nextStart, draft?.to ? `${formatLocalDate(draft.to)}T${end.slice(11) || "23:59"}` : "");
    setOpen(false);
  }, [draft, start, end, originalStart, onChange]);
  React.useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) commit();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open, commit]);
  const selected = open ? draft : { from: parseDateParam(start.slice(0, 10)), to: parseDateParam(end.slice(0, 10)) };
  return (
    <div className="space-y-4">
      <div
        ref={ref}
        className="relative"
        onKeyDown={(event) => {
          if (open && event.key === "Escape") {
            event.stopPropagation();
            setOpen(false);
          }
        }}
      >
        <DateRangeFilterDropdown
          label="게시기간"
          hideLabel
          error={error}
          triggerClassName={`bg-white font-normal ${selected?.from ? "text-gray-800" : "text-gray-400"}`}
          minDate={parseDateParam(minimum.slice(0, 10))}
          placeholder="시작일 ~ 종료일"
          value={
            selected?.from
              ? `${formatLocalDate(selected.from)} ~ ${selected.to ? formatLocalDate(selected.to) : ""}`
              : ""
          }
          selected={selected}
          isOpen={open && !disabled}
          onToggleOpen={() => {
            if (disabled) return;
            if (open) {
              commit();
              return;
            }
            setMinimum(earliestStart());
            setDraft({ from: parseDateParam(start.slice(0, 10)), to: parseDateParam(end.slice(0, 10)) });
            setOpen(true);
          }}
          onSelect={setDraft}
          onReset={() => setDraft(undefined)}
          onConfirm={commit}
          presetOptions={[]}
          onPresetSelect={() => {}}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-xs font-semibold text-gray-600">시작 시간</span>
          <InputField
            type="time"
            className="h-11 bg-white px-4 text-sm font-normal"
            aria-label="게시 시작 시간"
            disabled={disabled || !start}
            value={start.slice(11) || "00:00"}
            min={start !== originalStart && start.slice(0, 10) === minimum.slice(0, 10) ? minimum.slice(11) : undefined}
            onChange={(event) => {
              const next = `${start.slice(0, 10)}T${event.target.value}`;
              if (event.target.value && (next === originalStart || next >= earliestStart())) onChange(next, end);
            }}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-xs font-semibold text-gray-600">종료 시간</span>
          <InputField
            type="time"
            className="h-11 bg-white px-4 text-sm font-normal"
            aria-label="게시 종료 시간"
            disabled={disabled || !end}
            value={end.slice(11) || "23:59"}
            onChange={(event) => onChange(start, `${end.slice(0, 10)}T${event.target.value}`)}
          />
        </label>
      </div>
    </div>
  );
}
