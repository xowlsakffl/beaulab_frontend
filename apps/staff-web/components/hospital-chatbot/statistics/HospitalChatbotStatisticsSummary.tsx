import type { ReactNode } from "react";
import { SummaryCardsGrid, SummaryCountCard } from "@/components/common/SummaryCountCard";
import {
  CHATBOT_STATISTICS_SMALL_SAMPLE,
  formatChatbotNumber,
  formatChatbotRatio,
  formatChatbotSeconds,
  formatChatbotTrend,
  usageCollectedForPeriod,
  usageCollectedNote,
  type ChatbotStatisticsOverview,
  type ChatbotStatisticsSeconds,
} from "@/lib/hospital-chatbot/statistics";

type HospitalChatbotStatisticsSummaryProps = {
  overview: ChatbotStatisticsOverview | null;
  loading?: boolean;
  liveStale?: boolean;
};

type StatisticsSummaryItem = { label: string; value: string; description?: ReactNode };

function StatisticsSummary({ items, loading }: { items: StatisticsSummaryItem[]; loading: boolean }) {
  return (
    <SummaryCardsGrid
      variant="board"
      aria-label="챗봇 통계 요약"
      aria-busy={loading}
      className="grid-cols-2 rounded-t-none border-b-0 @min-[1000px]/chatbot-statistics:grid-cols-4"
    >
      {items.map((item) => (
        <SummaryCountCard key={item.label} layout="board" loading={loading} {...item} />
      ))}
    </SummaryCardsGrid>
  );
}

const PLACEHOLDER_LABELS = [
  "상담 요청",
  "연결률",
  "대기 초과율",
  "대기 시간 중앙값",
  "첫 응답 중앙값",
  "상담 시간 중앙값",
  "챗봇 → 상담 전환",
  "지금 대기 중",
];

function secondsItem(label: string, value: ChatbotStatisticsSeconds, hint: string): StatisticsSummaryItem {
  return {
    label,
    value: formatChatbotSeconds(value.median),
    description:
      value.sample === 0 ? (
        hint
      ) : (
        <span>
          P90 {formatChatbotSeconds(value.p90)}
          {/* 두 건의 중앙값을 통계로 읽으면 안 된다. 표본이 적으면 옆에 적는다. */}
          {value.sample < CHATBOT_STATISTICS_SMALL_SAMPLE ? ` · 표본 ${value.sample}건` : ""}
        </span>
      ),
  };
}

export function HospitalChatbotStatisticsSummary({
  overview,
  loading = false,
  liveStale = false,
}: HospitalChatbotStatisticsSummaryProps) {
  if (!overview) {
    return <StatisticsSummary loading={loading} items={PLACEHOLDER_LABELS.map((label) => ({ label, value: "-" }))} />;
  }

  const { summary, live, funnel, period } = overview;
  const collected = usageCollectedForPeriod(funnel.collectedSince, period.to);
  const collectedNote = usageCollectedNote(funnel.collectedSince, period.from);

  const items: StatisticsSummaryItem[] = [
    {
      label: "상담 요청",
      value: `${formatChatbotNumber(summary.requested)}건`,
      description: formatChatbotTrend(summary.requested, summary.requestedPrevious) ?? undefined,
    },
    {
      label: "연결률",
      value: formatChatbotRatio(summary.connected, summary.requested),
      description: `${formatChatbotNumber(summary.connected)}건 연결`,
    },
    {
      label: "대기 초과율",
      value: formatChatbotRatio(summary.timedOut, summary.requested),
      description: `${formatChatbotNumber(summary.timedOut)}건 놓침 · 사용자 취소 ${formatChatbotNumber(summary.userCanceled)}건`,
    },
    secondsItem("대기 시간 중앙값", summary.waitingSeconds, "연결된 상담이 없습니다"),
    secondsItem("첫 응답 중앙값", summary.firstResponseSeconds, "상담원이 답한 상담이 없습니다"),
    // 4칸 그리드에 카드 8개. 집계가 이미 주는 값이라 빈 칸 대신 올린다.
    secondsItem("상담 시간 중앙값", summary.consultationSeconds, "종료된 상담이 없습니다"),
    {
      label: "챗봇 → 상담 전환",
      value: collected ? formatChatbotRatio(funnel.requested, funnel.opened) : "수집 시작 전",
      description: collected
        ? `열람 ${formatChatbotNumber(funnel.opened)} → 질문 ${formatChatbotNumber(funnel.qnaViewed)} → 상담 ${formatChatbotNumber(funnel.requested)}${collectedNote ? ` · ${collectedNote}` : ""}`
        : "이용 이벤트가 아직 없습니다",
    },
    {
      label: "지금 대기 중",
      value: `${formatChatbotNumber(live.waiting)}건`,
      description:
        live.waiting > 0
          ? `최장 ${formatChatbotSeconds(live.longestWaitingSeconds)}${liveStale ? " · 갱신 실패" : ""}`
          : liveStale
            ? "갱신 실패"
            : "30초마다 갱신",
    },
  ];

  return <StatisticsSummary loading={loading} items={items} />;
}
