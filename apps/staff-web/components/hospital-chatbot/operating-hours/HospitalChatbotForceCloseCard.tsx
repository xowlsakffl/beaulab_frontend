"use client";

import { Card, FormSettingToggleRow, InputField } from "@beaulab/ui-admin";

type HospitalChatbotForceCloseCardProps = {
  isForceClosed: boolean;
  forceClosedReason: string;
  disabled: boolean;
  onToggle: (checked: boolean) => void;
  onReasonChange: (value: string) => void;
};

export function HospitalChatbotForceCloseCard({
  isForceClosed,
  forceClosedReason,
  disabled,
  onToggle,
  onReasonChange,
}: HospitalChatbotForceCloseCardProps) {
  return (
    <Card className="min-w-0 rounded-xl p-0">
      <FormSettingToggleRow
        title="상담원 연결 즉시 중단"
        description="켜 두는 동안 요일·휴무일 설정과 무관하게 상담원 연결을 닫습니다. 직접 끌 때까지 유지되며 Q&A는 계속 이용할 수 있습니다."
        checked={isForceClosed}
        disabled={disabled}
        isLast
        onChange={onToggle}
      >
        {isForceClosed ? (
          <div className="mt-3">
            <label className="mb-1.5 block staff-filter-inline-label" htmlFor="chatbot-force-closed-reason">
              중단 사유 (선택, 내부 확인용)
            </label>
            <InputField
              id="chatbot-force-closed-reason"
              value={forceClosedReason}
              maxLength={255}
              disabled={disabled}
              placeholder="예: 시스템 점검"
              onChange={(event) => onReasonChange(event.target.value)}
            />
          </div>
        ) : null}
      </FormSettingToggleRow>
    </Card>
  );
}
