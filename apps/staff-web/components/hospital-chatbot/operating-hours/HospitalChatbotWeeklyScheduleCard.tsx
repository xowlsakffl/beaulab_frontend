"use client";

import { Card, FormSettingToggleRow, InputField } from "@beaulab/ui-admin";

import {
  HOSPITAL_CHATBOT_WEEKDAYS,
  type HospitalChatbotDaySchedule,
} from "@/lib/hospital-chatbot/operating-hours";

type HospitalChatbotWeeklyScheduleCardProps = {
  weeklySchedule: HospitalChatbotDaySchedule[];
  disabled: boolean;
  onChange: (dayOfWeek: number, next: Partial<HospitalChatbotDaySchedule>) => void;
};

export function HospitalChatbotWeeklyScheduleCard({
  weeklySchedule,
  disabled,
  onChange,
}: HospitalChatbotWeeklyScheduleCardProps) {
  return (
    <Card className="min-w-0 rounded-xl p-0">
      <div className="border-b border-gray-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-800">요일별 상담 운영시간</h2>
        <p className="mt-1 text-xs text-gray-500">
          시작 시간은 포함하고 종료 시간은 제외합니다. 자정을 넘기는 구간은 설정할 수 없습니다.
        </p>
      </div>

      {weeklySchedule.map((day, index) => {
        const label = HOSPITAL_CHATBOT_WEEKDAYS.find((item) => item.day === day.dayOfWeek)?.label ?? `${day.dayOfWeek}`;

        return (
          <FormSettingToggleRow
            key={day.dayOfWeek}
            title={label}
            description={day.isOpen ? "상담원 연결을 받는 요일입니다." : "이 요일은 상담원 연결을 받지 않습니다."}
            checked={day.isOpen}
            disabled={disabled}
            isLast={index === weeklySchedule.length - 1}
            onChange={(checked) => onChange(day.dayOfWeek, { isOpen: checked })}
          >
            {day.isOpen ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <InputField
                  id={`chatbot-opens-at-${day.dayOfWeek}`}
                  type="time"
                  value={day.opensAt}
                  disabled={disabled}
                  className="w-[140px]"
                  onChange={(event) => onChange(day.dayOfWeek, { opensAt: event.target.value })}
                />
                <span className="text-sm text-gray-400">~</span>
                <InputField
                  id={`chatbot-closes-at-${day.dayOfWeek}`}
                  type="time"
                  value={day.closesAt}
                  disabled={disabled}
                  className="w-[140px]"
                  onChange={(event) => onChange(day.dayOfWeek, { closesAt: event.target.value })}
                />
              </div>
            ) : null}
          </FormSettingToggleRow>
        );
      })}
    </Card>
  );
}
