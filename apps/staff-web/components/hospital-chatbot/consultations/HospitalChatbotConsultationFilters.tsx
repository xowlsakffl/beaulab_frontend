import React from "react";
import type { DateRange } from "react-day-picker";
import { Button, DateRangeFilterDropdown } from "@beaulab/ui-admin";

import {
  STANDARD_DATE_PRESET_OPTIONS,
  buildPresetDateRange,
  formatDateRange,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";

type HospitalChatbotConsultationFiltersProps = {
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  range: DateRange | undefined;
  onRangeChange: (range: DateRange | undefined) => void;
  onApply: () => void;
  onReset: () => void;
};

const labelClass = "staff-filter-inline-label";

/**
 * 목록 위에 접혀 있는 조건 폼.
 *
 * 상태는 여기 없다. 탭이 정한다. 왼쪽 목록이 좁아서 칸을 두 줄로 쌓는다.
 */
export function HospitalChatbotConsultationFilters({
  anchorRef,
  onClose,
  range,
  onRangeChange,
  onApply,
  onReset,
}: HospitalChatbotConsultationFiltersProps) {
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);

  const panelRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const dismiss = (event: MouseEvent) => {
      if (
        datePickerOpen ||
        panelRef.current?.contains(event.target as Node) ||
        anchorRef.current?.contains(event.target as Node)
      )
        return;
      onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (datePickerOpen) setDatePickerOpen(false);
      else {
        onClose();
        anchorRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [anchorRef, datePickerOpen, onClose]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="상담 조건"
      className="absolute top-full right-0 z-40 w-[360px] max-w-[calc(100vw-32px)] space-y-4 rounded-lg border border-gray-200 bg-white p-4 shadow-lg"
    >
      <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3">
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

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          초기화
        </Button>
        <Button type="button" variant="brand" size="sm" onClick={onApply}>
          적용
        </Button>
      </div>
    </div>
  );
}
