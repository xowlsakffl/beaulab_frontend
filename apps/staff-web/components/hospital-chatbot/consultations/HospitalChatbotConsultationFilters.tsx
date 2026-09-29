import React from "react";
import type { DateRange } from "react-day-picker";
import { Button, DateRangeFilterDropdown, InputField } from "@beaulab/ui-admin";

import {
  STANDARD_DATE_PRESET_OPTIONS,
  buildPresetDateRange,
  formatDateRange,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import type { HospitalChatbotManageFilters } from "@/lib/hospital-chatbot/consultation-manage";

type HospitalChatbotConsultationFiltersProps = {
  draft: HospitalChatbotManageFilters;
  range: DateRange | undefined;
  exporting: boolean;
  /** 폼을 고쳐 놓고 검색을 누르지 않은 상태. 이때 내보내면 화면과 다른 파일을 받는다. */
  dirty: boolean;
  onChange: (next: Partial<HospitalChatbotManageFilters>) => void;
  onRangeChange: (range: DateRange | undefined) => void;
  onApply: () => void;
  onReset: () => void;
  onExport: () => void;
};

const labelClass = "mb-1 block staff-filter-inline-label";

/**
 * 목록 위에 접혀 있는 조건 폼.
 *
 * 상태는 여기 없다. 탭이 정한다. 왼쪽 목록이 좁아서 칸을 두 줄로 쌓는다.
 */
export function HospitalChatbotConsultationFilters({
  draft,
  range,
  exporting,
  dirty,
  onChange,
  onRangeChange,
  onApply,
  onReset,
  onExport,
}: HospitalChatbotConsultationFiltersProps) {
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);

  const applyOnEnter = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    onApply();
  };

  const digitsOnly = (value: string) => value.replace(/\D/g, "");

  return (
    <div className="space-y-3 border-b border-gray-200 bg-gray-50/70 px-4 py-3">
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

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass} htmlFor="chatbot-filter-requester">
            요청자
          </label>
          <InputField
            id="chatbot-filter-requester"
            value={draft.requester}
            maxLength={100}
            placeholder="요청자 이름"
            onChange={(event) => onChange({ requester: event.target.value })}
            onKeyDown={applyOnEnter}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="chatbot-filter-hospital">
            병원 ID
          </label>
          <InputField
            id="chatbot-filter-hospital"
            value={draft.hospitalId}
            inputMode="numeric"
            placeholder="예: 12"
            onChange={(event) => onChange({ hospitalId: digitsOnly(event.target.value) })}
            onKeyDown={applyOnEnter}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="chatbot-filter-staff">
            상담원 ID
          </label>
          <InputField
            id="chatbot-filter-staff"
            value={draft.assignedStaffId}
            inputMode="numeric"
            placeholder="예: 5"
            onChange={(event) => onChange({ assignedStaffId: digitsOnly(event.target.value) })}
            onKeyDown={applyOnEnter}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="chatbot-filter-id">
            상담 ID
          </label>
          <InputField
            id="chatbot-filter-id"
            value={draft.consultationId}
            inputMode="numeric"
            placeholder="예: 137"
            onChange={(event) => onChange({ consultationId: digitsOnly(event.target.value) })}
            onKeyDown={applyOnEnter}
          />
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          초기화
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={exporting || dirty}
          // 조용히 다른 조건의 파일을 주느니 왜 못 누르는지 말해 주는 편이 낫다.
          title={dirty ? "검색을 먼저 눌러 주세요. 지금 목록에 보이는 조건으로 내보냅니다." : undefined}
          onClick={onExport}
        >
          {exporting ? "내려받는 중..." : "CSV 내보내기"}
        </Button>
        <Button type="button" variant="brand" size="sm" onClick={onApply}>
          검색
        </Button>
      </div>
    </div>
  );
}
