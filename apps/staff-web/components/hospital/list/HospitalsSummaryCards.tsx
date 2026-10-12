"use client";

import type { HospitalSummary } from "@/lib/hospital/list";
import { CirclePause, CircleX, ClipboardClock, LogOut, Moon, type LucideIcon } from "@beaulab/ui-admin";

export type HospitalSummaryCardKey = "pending" | "rejected" | "dormant" | "suspended" | "withdrawn";

type HospitalsSummaryCardsProps = {
  summary: HospitalSummary | null;
  activeKey?: HospitalSummaryCardKey | null;
  onSelect?: (key: HospitalSummaryCardKey) => void;
};

type HospitalSummaryCard = {
  key: HospitalSummaryCardKey;
  label: string;
  value: number | string;
  icon: LucideIcon;
};

export function HospitalsSummaryCards({ summary, activeKey = null, onSelect }: HospitalsSummaryCardsProps) {
  const cards = [
    {
      key: "pending",
      label: "검수 신청",
      value: summary?.pending_review_hospitals ?? "-",
      icon: ClipboardClock,
    },
    {
      key: "rejected",
      label: "검수 반려",
      value: summary?.rejected_review_hospitals ?? "-",
      icon: CircleX,
    },
    {
      key: "suspended",
      label: "운영중지",
      value: summary?.suspended_hospitals ?? "-",
      icon: CirclePause,
    },
    {
      key: "withdrawn",
      label: "탈퇴",
      value: summary?.withdrawn_hospitals ?? "-",
      icon: LogOut,
    },
    {
      key: "dormant",
      label: "휴면 계정",
      value: summary?.dormant_hospitals ?? "-",
      icon: Moon,
    },
  ] satisfies HospitalSummaryCard[];

  return (
    <div className="flex items-stretch overflow-hidden rounded-t-lg border-b border-gray-200">
      <div className="grid min-w-0 flex-1 grid-cols-5 divide-x divide-gray-200" role="group" aria-label="병의원 현황">
        {cards.map((card) => {
          const Icon = card.icon;
          const active = activeKey === card.key;
          const displayValue = typeof card.value === "number" ? card.value.toLocaleString() : card.value;

          return (
            <div key={card.key} className="min-w-0">
              <button
                type="button"
                aria-pressed={active}
                aria-label={`${card.label} ${displayValue}개`}
                onClick={() => onSelect?.(card.key)}
                className={`flex h-24 w-full min-w-0 flex-col justify-center gap-2 px-6 py-5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none focus-visible:ring-inset ${active ? "bg-brand-50" : "hover:bg-gray-50"}`}
              >
                <span className="flex items-center gap-2 text-[13px] font-medium whitespace-nowrap text-gray-500">
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-brand-500" strokeWidth={1.8} />
                  {card.label}
                </span>
                <span className="flex items-baseline gap-1.5 pl-6">
                  <strong
                    className={`text-[22px] leading-6 font-semibold tabular-nums ${active ? "text-brand-600" : "text-gray-900"}`}
                  >
                    {displayValue}
                  </strong>
                  <span className="text-xs font-normal text-gray-400">개</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
