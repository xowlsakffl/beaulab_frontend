"use client";

import { SummaryCardsGrid, SummaryCountCard } from "@/components/common/SummaryCountCard";
import type { HospitalEntrySummary } from "@/lib/hospital-entry/list";
import { BadgeCheck, CircleX, SearchCheck, Send, type LucideIcon } from "@beaulab/ui-admin";

export type HospitalEntrySummaryCardKey = "pending" | "reviewing" | "approved" | "rejected";

type HospitalEntriesSummaryCardsProps = {
  summary: HospitalEntrySummary | null;
  activeKey?: HospitalEntrySummaryCardKey | null;
  onSelect?: (key: HospitalEntrySummaryCardKey) => void;
};

export function HospitalEntriesSummaryCards({ summary, activeKey = null, onSelect }: HospitalEntriesSummaryCardsProps) {
  const cards = [
    { key: "pending", label: "신청", value: summary?.pending ?? "-", icon: Send },
    {
      key: "reviewing",
      label: "검수",
      value: summary?.reviewing ?? "-",
      icon: SearchCheck,
    },
    {
      key: "approved",
      label: "승인",
      value: summary?.approved ?? "-",
      icon: BadgeCheck,
    },
    {
      key: "rejected",
      label: "반려",
      value: summary?.rejected ?? "-",
      icon: CircleX,
    },
  ] satisfies ReadonlyArray<{
    key: HospitalEntrySummaryCardKey;
    label: string;
    value: number | string;
    icon: LucideIcon;
  }>;

  return (
    <SummaryCardsGrid className="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" variant="board">
      {cards.map((card) => (
        <SummaryCountCard
          key={card.key}
          label={card.label}
          value={card.value}
          unit="건"
          icon={card.icon}
          pressed={activeKey === card.key}
          onClick={() => onSelect?.(card.key)}
          layout="board"
        />
      ))}
    </SummaryCardsGrid>
  );
}
