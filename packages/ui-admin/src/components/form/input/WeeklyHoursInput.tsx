"use client";

import Select from "../Select";
import Checkbox from "./Checkbox";

const days = [
  ["mon", "월"],
  ["tue", "화"],
  ["wed", "수"],
  ["thu", "목"],
  ["fri", "금"],
  ["sat", "토"],
  ["sun", "일"],
] as const;
type Day = (typeof days)[number][0];
export type WeeklyHoursValue = Record<Day, { is_closed: boolean; start: string; end: string }>;
const times = Array.from(
  { length: 48 },
  (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`,
);

export function WeeklyHoursInput({
  value,
  onChange,
  errors = {},
  idPrefix = "operation-hours",
}: {
  value: WeeklyHoursValue;
  onChange: (value: WeeklyHoursValue) => void;
  errors?: Partial<Record<Day, string>>;
  idPrefix?: string;
}) {
  const update = (day: Day, patch: Partial<WeeklyHoursValue[Day]>) =>
    onChange({ ...value, [day]: { ...value[day], ...patch } });
  return (
    <div className="space-y-2">
      {days.map(([day, label]) => {
        const item = value[day];
        // 기존에 저장된 30분 단위 외 시간도 선택값에서 유지한다.
        const options = [...new Set([...times, item.start, item.end].filter(Boolean))].sort();
        return (
          <div key={day}>
            <div className="grid grid-cols-[1.5rem_6.75rem_1rem_6.75rem_auto] items-center gap-2">
              <span className="text-sm font-semibold text-gray-700">{label}</span>
              <div>
                <label htmlFor={`${idPrefix}-${day}-start`} className="sr-only">
                  {label} 시작 시간
                </label>
                <Select
                  id={`${idPrefix}-${day}-start`}
                  value={item.start}
                  placeholder="시간"
                  options={options.map((time) => ({ value: time, label: time }))}
                  disabled={item.is_closed}
                  className="bg-white pr-8"
                  error={Boolean(errors[day])}
                  onChange={(start) => update(day, { start, end: item.end && item.end < start ? start : item.end })}
                />
              </div>
              <span className="text-center text-sm text-gray-500">~</span>
              <div>
                <label htmlFor={`${idPrefix}-${day}-end`} className="sr-only">
                  {label} 종료 시간
                </label>
                <Select
                  id={`${idPrefix}-${day}-end`}
                  value={item.end}
                  placeholder="시간"
                  options={options
                    .filter((time) => !item.start || time >= item.start || time === item.end)
                    .map((time) => ({ value: time, label: time }))}
                  disabled={item.is_closed}
                  className="bg-white pr-8"
                  error={Boolean(errors[day])}
                  onChange={(end) => update(day, { end })}
                />
              </div>
              <div className="w-fit justify-self-start">
                <Checkbox
                  checked={item.is_closed}
                  onChange={(is_closed) => update(day, { is_closed })}
                  ariaLabel={`${label}요일 휴진`}
                  label="휴진"
                />
              </div>
            </div>
            {errors[day] && (
              <p role="alert" className="mt-1.5 text-xs text-error-500">
                {errors[day]}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
