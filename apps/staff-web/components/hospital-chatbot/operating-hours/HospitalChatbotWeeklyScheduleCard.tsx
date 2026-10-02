"use client";

import { Select, Switch } from "@beaulab/ui-admin";
import { HOSPITAL_CHATBOT_WEEKDAYS, type HospitalChatbotDaySchedule } from "@/lib/hospital-chatbot/operating-hours";

const times = Array.from({ length: 48 }, (_, i) => {
  const value = `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`;
  return { value, label: value };
});

function TimeSelect({
  label,
  value,
  disabled,
  options,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  options: typeof times;
  onChange: (value: string) => void;
}) {
  const available =
    value && !options.some((item) => item.value === value)
      ? [...options, { value, label: value }].sort((a, b) => a.value.localeCompare(b.value))
      : options;
  return (
    <Select
      aria-label={label}
      value={value}
      options={available}
      placeholder="시간"
      disabled={disabled}
      className="h-10! bg-white px-3 py-2 pr-8 text-xs"
      onChange={onChange}
    />
  );
}

export function HospitalChatbotWeeklyScheduleCard({
  weeklySchedule,
  disabled,
  onChange,
}: {
  weeklySchedule: HospitalChatbotDaySchedule[];
  disabled: boolean;
  onChange: (dayOfWeek: number, next: Partial<HospitalChatbotDaySchedule>) => void;
}) {
  return (
    <div className="divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200">
      {weeklySchedule.map((day) => {
        const label = HOSPITAL_CHATBOT_WEEKDAYS.find((item) => item.day === day.dayOfWeek)?.label ?? `${day.dayOfWeek}`;
        return (
          <div key={day.dayOfWeek} className="px-3 py-3 sm:px-4">
            <div className="flex flex-wrap items-center gap-3">
              <Switch
                ariaLabel={`${label} 상담 운영`}
                checked={day.isOpen}
                disabled={disabled}
                onChange={(isOpen) => onChange(day.dayOfWeek, { isOpen })}
              />
              <div className="grid min-w-0 flex-1 grid-cols-[1.5rem_minmax(0,1fr)_1rem_minmax(0,1fr)] items-center gap-2 sm:flex-none sm:grid-cols-[1.5rem_7.5rem_1rem_7.5rem]">
                <span className="text-sm font-semibold text-gray-700">{label.slice(0, 1)}</span>
                {day.isOpen ? (
                  <>
                    <TimeSelect
                      label={`${label} 시작 시간`}
                      value={day.opensAt}
                      options={times}
                      disabled={disabled}
                      onChange={(opensAt) => onChange(day.dayOfWeek, { opensAt })}
                    />
                    <span className="text-center text-sm text-gray-400">~</span>
                    <TimeSelect
                      label={`${label} 종료 시간`}
                      value={day.closesAt}
                      options={times.filter((item) => item.value > day.opensAt)}
                      disabled={disabled}
                      onChange={(closesAt) => onChange(day.dayOfWeek, { closesAt })}
                    />
                  </>
                ) : (
                  <span className="col-span-3 min-h-10 content-center text-sm font-medium text-gray-500">
                    운영 없음
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function HospitalChatbotLunchTime({
  startsAt,
  endsAt,
  disabled,
  onChange,
}: {
  startsAt: string;
  endsAt: string;
  disabled: boolean;
  onChange: (startsAt: string, endsAt: string) => void;
}) {
  const enabled = Boolean(startsAt || endsAt);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Switch
        ariaLabel="점심시간 사용"
        checked={enabled}
        disabled={disabled}
        onChange={(checked) => onChange(checked ? "12:00" : "", checked ? "13:00" : "")}
      />
      {enabled ? (
        <div className="grid min-w-0 grid-cols-[minmax(0,7.5rem)_1rem_minmax(0,7.5rem)] items-center gap-2">
          <TimeSelect
            label="점심 시작 시간"
            value={startsAt}
            options={times}
            disabled={disabled}
            onChange={(value) => onChange(value, endsAt)}
          />
          <span className="text-center text-sm text-gray-400">~</span>
          <TimeSelect
            label="점심 종료 시간"
            value={endsAt}
            options={times.filter((item) => item.value > startsAt)}
            disabled={disabled}
            onChange={(value) => onChange(startsAt, value)}
          />
        </div>
      ) : (
        <span className="text-sm text-gray-500">점심시간 없음</span>
      )}
    </div>
  );
}
