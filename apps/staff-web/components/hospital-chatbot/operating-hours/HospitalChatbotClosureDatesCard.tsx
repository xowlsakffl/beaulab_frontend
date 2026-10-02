"use client";

import React from "react";
import { Button, InputField, DateRangeFilterDropdown, Label, Plus, Trash2, CalendarDays } from "@beaulab/ui-admin";
import type { DateRange } from "react-day-picker";

import {
  addHospitalChatbotClosureRange,
  type HospitalChatbotClosureDate,
} from "@/lib/hospital-chatbot/operating-hours";

type HospitalChatbotClosureDatesCardProps = {
  closureDates: HospitalChatbotClosureDate[];
  disabled: boolean;
  onChange: (next: HospitalChatbotClosureDate[]) => void;
};

export function HospitalChatbotClosureDatesCard({
  closureDates,
  disabled,
  onChange,
}: HospitalChatbotClosureDatesCardProps) {
  const [range, setRange] = React.useState<DateRange>();
  const [calendarOpen, setCalendarOpen] = React.useState(false);
  const calendarRef = React.useRef<HTMLDivElement | null>(null);
  const dateValue = (date?: Date) =>
    date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
      : "";
  const date = dateValue(range?.from);
  const endDate = dateValue(range?.to ?? range?.from);
  React.useEffect(() => {
    if (!calendarOpen) return;
    const outside = (event: MouseEvent) => {
      if (!calendarRef.current?.contains(event.target as Node)) setCalendarOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCalendarOpen(false);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [calendarOpen]);
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const add = React.useCallback(() => {
    const result = addHospitalChatbotClosureRange(closureDates, date, endDate, reason);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }

    setError(null);
    onChange(result.dates);
    setRange(undefined);
    setCalendarOpen(false);
    setReason("");
  }, [closureDates, date, endDate, onChange, reason]);

  return (
    <section className="min-w-0 border-t border-gray-200 pt-6">
      <div className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-gray-800">지정 휴무일</h2>
          <span className="text-xs text-gray-400">{closureDates.length}개</span>
        </div>
      </div>

      <div className="space-y-4">
        <fieldset
          disabled={disabled}
          className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)_auto] sm:items-end"
        >
          <DateRangeFilterDropdown
            label="휴무 기간"
            value={date ? (date === endDate ? date : `${date} ~ ${endDate}`) : ""}
            placeholder="휴무 기간을 선택해 주세요."
            selected={range}
            isOpen={calendarOpen && !disabled}
            containerRef={calendarRef}
            onToggleOpen={() => setCalendarOpen((open) => !open)}
            onSelect={(next) => {
              setRange(next);
              setError(null);
            }}
            onReset={() => setRange(undefined)}
            onConfirm={() => setCalendarOpen(false)}
            presetOptions={[]}
            onPresetSelect={() => {}}
          />
          <div>
            <Label htmlFor="chatbot-closure-reason">사유 (선택)</Label>
            <InputField
              id="chatbot-closure-reason"
              value={reason}
              maxLength={255}
              disabled={disabled}
              placeholder="예: 설 연휴"
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="brand"
            className="h-11 gap-1.5"
            title="휴무일 추가"
            aria-label="휴무일 추가"
            disabled={disabled}
            onClick={add}
          >
            <Plus className="size-4" />
            추가
          </Button>
        </fieldset>

        {error ? (
          <p role="alert" className="text-xs leading-5 text-error-500">
            {error}
          </p>
        ) : null}

        {closureDates.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-gray-400">
            <CalendarDays aria-hidden className="size-4" />
            <p>등록한 휴무일이 없습니다.</p>
          </div>
        ) : (
          <ul className="max-h-64 divide-y divide-gray-100 overflow-y-auto">
            {closureDates.map((item) => (
              <li key={item.date} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50">
                <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[280px_minmax(0,1fr)] sm:items-center sm:gap-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-gray-800">
                    <CalendarDays aria-hidden className="size-4 shrink-0 text-gray-400" />
                    {item.date.replaceAll("-", ".")}
                    {item.endDate && item.endDate !== item.date ? ` ~ ${item.endDate.replaceAll("-", ".")}` : ""}
                  </p>
                  {item.reason ? <p className="text-sm break-words text-gray-500">{item.reason}</p> : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title="휴무일 삭제"
                  aria-label={`${item.date} 휴무일 삭제`}
                  disabled={disabled}
                  onClick={() => onChange(closureDates.filter((closure) => closure.date !== item.date))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
