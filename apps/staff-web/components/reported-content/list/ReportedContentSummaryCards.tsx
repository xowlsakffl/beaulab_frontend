"use client";

import { SummaryCardsGrid, SummaryCountCard } from "@/components/common/SummaryCountCard";
import type { ReportedContentSummary, ReportedContentSummaryCardKey } from "@/lib/reported-content/list";
import { CalendarDays, Eye, EyeOff, Siren, type LucideIcon } from "@beaulab/ui-admin";

type ReportedContentSummaryCardsProps = {
  summary: ReportedContentSummary | null;
  activeKey?: ReportedContentSummaryCardKey | null;
  onSelect?: (key: ReportedContentSummaryCardKey) => void;
};

export function ReportedContentSummaryCards({ summary, activeKey = null, onSelect }: ReportedContentSummaryCardsProps) {
  const cards = [
    {
      key: "today_report",
      label: "오늘의 신고",
      value: summary?.today_report_count ?? "-",
      icon: CalendarDays,
    },
    {
      key: "reported_or_auto_blocked",
      label: "신고접수/자동차단",
      value: summary?.reported_or_auto_blocked_count ?? "-",
      icon: Siren,
    },
    {
      key: "recent_30_days_admin_hidden",
      label: "(최근 30일 설정된)노출중지",
      value: summary?.recent_30_days_admin_hidden_count ?? "-",
      icon: EyeOff,
    },
    {
      key: "recent_30_days_normal_visible",
      label: "(최근 30일 설정된)정상노출",
      value: summary?.recent_30_days_normal_visible_count ?? "-",
      icon: Eye,
    },
  ] satisfies ReadonlyArray<{
    key: ReportedContentSummaryCardKey;
    label: string;
    value: number | string;
    icon: LucideIcon;
  }>;

  return (
    <SummaryCardsGrid className="grid-cols-1 md:grid-cols-2 xl:grid-cols-4" variant="board">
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
