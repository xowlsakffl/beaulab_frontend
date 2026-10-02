"use client";

import { Switch, InputField, Label } from "@beaulab/ui-admin";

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
    <section className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-gray-800">상담 연결 중단</h2>
        <Switch ariaLabel="상담 연결 중단" checked={isForceClosed} disabled={disabled} onChange={onToggle} />
      </div>
      <p className="mt-2 text-sm text-gray-500">
        중단 설정을 저장하면 신규 상담 요청이 차단됩니다. 진행 중인 상담과 Q&A는 계속 이용할 수 있습니다.
      </p>
      {isForceClosed && (
        <div className="pt-4">
          <div>
            <Label htmlFor="chatbot-force-closed-reason">중단 사유 (선택)</Label>
            <InputField
              id="chatbot-force-closed-reason"
              value={forceClosedReason}
              maxLength={255}
              disabled={disabled}
              placeholder="예: 시스템 점검"
              onChange={(event) => onReasonChange(event.target.value)}
            />
          </div>
        </div>
      )}
    </section>
  );
}
