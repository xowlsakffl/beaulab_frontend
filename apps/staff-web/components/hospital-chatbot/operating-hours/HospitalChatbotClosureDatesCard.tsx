"use client";

import React from "react";
import { Button, Card, InputField, SingleDatePickerField } from "@beaulab/ui-admin";

import {
  MAX_HOSPITAL_CHATBOT_CLOSURE_DATES,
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
  const [date, setDate] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const add = React.useCallback(() => {
    if (!date) {
      setError("휴무일 날짜를 선택해 주세요.");
      return;
    }
    if (closureDates.some((item) => item.date === date)) {
      setError("이미 등록한 휴무일입니다.");
      return;
    }
    if (closureDates.length >= MAX_HOSPITAL_CHATBOT_CLOSURE_DATES) {
      setError(`휴무일은 ${MAX_HOSPITAL_CHATBOT_CLOSURE_DATES}개까지 등록할 수 있습니다.`);
      return;
    }

    setError(null);
    onChange([...closureDates, { date, reason: reason.trim() }].sort((a, b) => a.date.localeCompare(b.date)));
    setDate("");
    setReason("");
  }, [closureDates, date, onChange, reason]);

  return (
    <Card className="min-w-0 rounded-xl p-0">
      <div className="border-b border-gray-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-800">휴무일</h2>
        <p className="mt-1 text-xs text-gray-500">
          공휴일과 임시 휴무를 등록합니다. 휴무일은 요일 설정보다 우선해 상담원 연결을 닫습니다.
        </p>
      </div>

      <div className="space-y-3 px-4 py-4">
        <div className="grid gap-2 sm:grid-cols-[180px_1fr_auto] sm:items-end">
          <SingleDatePickerField
            id="chatbot-closure-date"
            label="휴무 날짜"
            value={date}
            onChange={(value: string) => setDate(value)}
          />
          <div>
            <label className="mb-1.5 block staff-filter-inline-label" htmlFor="chatbot-closure-reason">
              사유 (선택)
            </label>
            <InputField
              id="chatbot-closure-reason"
              value={reason}
              maxLength={255}
              disabled={disabled}
              placeholder="예: 설 연휴"
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <Button type="button" variant="brandOutline" size="filter" disabled={disabled} onClick={add}>
            추가
          </Button>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-error-600">
            {error}
          </p>
        ) : null}

        {closureDates.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-200 px-4 py-6 text-center text-sm text-gray-400">
            등록한 휴무일이 없습니다.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {closureDates.map((item) => (
              <li key={item.date} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800">{item.date}</p>
                  {item.reason ? <p className="truncate text-xs text-gray-500">{item.reason}</p> : null}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="filter"
                  disabled={disabled}
                  onClick={() => onChange(closureDates.filter((closure) => closure.date !== item.date))}
                >
                  삭제
                </Button>
              </li>
            ))}
          </ul>
        )}

        <p className="text-right text-xs text-gray-400">
          {closureDates.length.toLocaleString()} / {MAX_HOSPITAL_CHATBOT_CLOSURE_DATES.toLocaleString()}
        </p>
      </div>
    </Card>
  );
}
