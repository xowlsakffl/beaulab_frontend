import React from "react";
import type { DateRange } from "react-day-picker";
import { Button, Card, DateRangeFilterDropdown, InputField } from "@beaulab/ui-admin";

import {
  STANDARD_DATE_PRESET_OPTIONS,
  buildPresetDateRange,
  formatDateRange,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import {
  RECORD_STATUS_OPTIONS,
  type HospitalChatbotRecordFilters,
} from "@/lib/hospital-chatbot/consultation-records";
import type { HospitalChatbotConsultationStatus } from "@/lib/hospital-chatbot/consultations";

type HospitalChatbotConsultationRecordFiltersProps = {
  draft: HospitalChatbotRecordFilters;
  range: DateRange | undefined;
  exporting: boolean;
  /** 폼을 고쳐 놓고 검색을 누르지 않은 상태. 이때 내보내면 화면과 다른 파일을 받는다. */
  dirty: boolean;
  onChange: (next: Partial<HospitalChatbotRecordFilters>) => void;
  onRangeChange: (range: DateRange | undefined) => void;
  onApply: () => void;
  onReset: () => void;
  onExport: () => void;
};

const labelClass = "mb-1.5 block staff-filter-inline-label";

export function HospitalChatbotConsultationRecordFilters({
  draft,
  range,
  exporting,
  dirty,
  onChange,
  onRangeChange,
  onApply,
  onReset,
  onExport,
}: HospitalChatbotConsultationRecordFiltersProps) {
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);

  const applyOnEnter = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    onApply();
  };

  const toggleStatus = (value: HospitalChatbotConsultationStatus) => {
    const next = draft.status.includes(value)
      ? draft.status.filter((status) => status !== value)
      : [...draft.status, value];

    // 전부 끄면 서버가 기본값(대기·진행)으로 되돌린다. 기록 화면에서는 그게 빈 화면보다 헷갈린다.
    onChange({ status: next });
  };

  return (
    <Card className="min-w-0 rounded-xl p-3">
      <div className="space-y-3">
        <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <span className={labelClass}>요청 기간</span>
            <DateRangeFilterDropdown
              label="요청 기간"
              hideLabel
              containerRef={datePickerRef}
              value={formatDateRange(range)}
              placeholder="기간 선택"
              selected={range}
              isOpen={datePickerOpen}
              presetOptions={STANDARD_DATE_PRESET_OPTIONS}
              onToggleOpen={() => setDatePickerOpen((open) => !open)}
              onSelect={onRangeChange}
              onPresetSelect={(preset) => onRangeChange(buildPresetDateRange(preset as StandardDatePresetKey))}
              onReset={() => {
                onRangeChange(undefined);
                setDatePickerOpen(false);
              }}
              onConfirm={() => setDatePickerOpen(false)}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="chatbot-record-requester">
              요청자
            </label>
            <InputField
              id="chatbot-record-requester"
              value={draft.requester}
              maxLength={100}
              placeholder="요청자 이름"
              onChange={(event) => onChange({ requester: event.target.value })}
              onKeyDown={applyOnEnter}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="chatbot-record-hospital">
              병원 ID
            </label>
            <InputField
              id="chatbot-record-hospital"
              value={draft.hospitalId}
              inputMode="numeric"
              placeholder="예: 12"
              onChange={(event) => onChange({ hospitalId: event.target.value.replace(/\D/g, "") })}
              onKeyDown={applyOnEnter}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="chatbot-record-staff">
              상담원 ID
            </label>
            <InputField
              id="chatbot-record-staff"
              value={draft.assignedStaffId}
              inputMode="numeric"
              placeholder="예: 5"
              onChange={(event) => onChange({ assignedStaffId: event.target.value.replace(/\D/g, "") })}
              onKeyDown={applyOnEnter}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="chatbot-record-id">
              상담 ID
            </label>
            <InputField
              id="chatbot-record-id"
              value={draft.consultationId}
              inputMode="numeric"
              placeholder="예: 137"
              onChange={(event) => onChange({ consultationId: event.target.value.replace(/\D/g, "") })}
              onKeyDown={applyOnEnter}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className={labelClass}>상태</span>
            <div className="flex flex-wrap gap-1.5">
              {RECORD_STATUS_OPTIONS.map((option) => {
                const on = draft.status.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={on}
                    className={`rounded-full border px-3 py-1 text-theme-xs font-medium transition ${
                      on
                        ? "border-brand-400 bg-brand-50 text-brand-700"
                        : "border-gray-200 text-gray-500 hover:bg-gray-50"
                    }`}
                    onClick={() => toggleStatus(option.value)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" size="filter" onClick={onReset}>
              초기화
            </Button>
            <Button
              type="button"
              variant="outline"
              size="filter"
              disabled={exporting || dirty}
              // 조용히 다른 조건의 파일을 주느니 왜 못 누르는지 말해 주는 편이 낫다.
              title={dirty ? "검색을 먼저 눌러 주세요. 지금 목록에 보이는 조건으로 내보냅니다." : undefined}
              onClick={onExport}
            >
              {exporting ? "내려받는 중..." : "CSV 내보내기"}
            </Button>
            <Button type="button" variant="brand" size="filter" onClick={onApply}>
              검색
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
