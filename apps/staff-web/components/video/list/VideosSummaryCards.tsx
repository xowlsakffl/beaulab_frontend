"use client";

import { SummaryCardsGrid, SummaryCountCard } from "@/components/common/SummaryCountCard";
import type { VideoSummary, VideoSummaryFilter } from "@/lib/video/list";
import { CirclePlay, EyeOff, Siren, type LucideIcon } from "@beaulab/ui-admin";

type VideosSummaryCardsProps = {
  summary: VideoSummary | null;
  activeKey?: VideoSummaryFilter | null;
  onSelect?: (key: VideoSummaryFilter) => void;
};

export function VideosSummaryCards({ summary, activeKey = null, onSelect }: VideosSummaryCardsProps) {
  const cards = [
    {
      key: "normal",
      label: "정상노출 동영상",
      value: summary?.normal_videos ?? "-",
      icon: CirclePlay,
    },
    {
      key: "limited",
      label: "노출제한 동영상",
      value: summary?.limited_videos ?? "-",
      icon: EyeOff,
    },
    {
      key: "reported",
      label: "신고접수 동영상",
      value: summary?.reported_videos ?? "-",
      icon: Siren,
    },
  ] satisfies ReadonlyArray<{
    key: VideoSummaryFilter;
    label: string;
    value: number | string;
    icon: LucideIcon;
  }>;

  return (
    <SummaryCardsGrid className="grid-cols-1 sm:grid-cols-3" variant="board">
      {cards.map((card) => (
        <SummaryCountCard
          key={card.key}
          label={card.label}
          value={card.value}
          unit="개"
          icon={card.icon}
          pressed={activeKey === card.key}
          onClick={() => onSelect?.(card.key)}
          layout="board"
        />
      ))}
    </SummaryCardsGrid>
  );
}
