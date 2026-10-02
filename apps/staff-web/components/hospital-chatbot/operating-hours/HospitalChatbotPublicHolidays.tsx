"use client";

import { PUBLIC_HOLIDAY_GROUPS } from "@/lib/hospital-chatbot/public-holidays";

export function HospitalChatbotPublicHolidays({
  value,
  disabled,
  onChange,
}: {
  value: string[];
  disabled: boolean;
  onChange: (codes: string[]) => void;
}) {
  return (
    <section className="min-w-0">
      <h3 className="mb-4 text-base font-semibold text-gray-800">공휴일 중 휴무일</h3>
      <div className="flex flex-wrap items-start gap-2">
        {PUBLIC_HOLIDAY_GROUPS.map((group) => (
          <div key={group[0].code} className="inline-flex">
            {group.map((holiday) => {
              const selected = value.includes(holiday.code);
              return (
                <button
                  key={holiday.code}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  className={`relative h-9 border px-3 text-xs font-medium outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-brand-300 disabled:opacity-50 ${group.length > 1 ? "-ml-px first:ml-0 first:rounded-l-lg last:rounded-r-lg" : "rounded-lg"} ${selected ? "z-10 border-brand-500 bg-brand-50 text-brand-700" : "border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300 hover:bg-gray-100"}`}
                  onClick={() =>
                    onChange(selected ? value.filter((code) => code !== holiday.code) : [...value, holiday.code])
                  }
                >
                  {holiday.label}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
