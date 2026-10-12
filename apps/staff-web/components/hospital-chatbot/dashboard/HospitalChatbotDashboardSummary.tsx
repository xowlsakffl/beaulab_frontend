import { DashboardSummary, type DashboardSummaryItem } from "@/components/common/DashboardSummary";
import {
  CHATBOT_DASHBOARD_SMALL_SAMPLE,
  formatChatbotNumber,
  formatChatbotRatio,
  formatChatbotSeconds,
  formatChatbotTrend,
  usageCollectedForPeriod,
  usageCollectedNote,
  type ChatbotDashboardOverview,
  type ChatbotDashboardSeconds,
} from "@/lib/hospital-chatbot/dashboard";

type HospitalChatbotDashboardSummaryProps = {
  overview: ChatbotDashboardOverview | null;
  loading?: boolean;
  liveStale?: boolean;
};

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

function secondsItem(label: string, value: ChatbotDashboardSeconds, hint: string): DashboardSummaryItem {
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
          {value.sample < CHATBOT_DASHBOARD_SMALL_SAMPLE ? ` · 표본 ${value.sample}건` : ""}
        </span>
      ),
  };
}

export function HospitalChatbotDashboardSummary({
  overview,
  loading = false,
  liveStale = false,
}: HospitalChatbotDashboardSummaryProps) {
  if (!overview) {
    return (
      <DashboardSummary
        label="병의원 챗봇 현황 요약"
        loading={loading}
        items={PLACEHOLDER_LABELS.map((label) => ({ label, value: "-" }))}
      />
    );
  }

  const { summary, live, funnel, period } = overview;
  const collected = usageCollectedForPeriod(funnel.collectedSince, period.to);
  const collectedNote = usageCollectedNote(funnel.collectedSince, period.from);

  const items: DashboardSummaryItem[] = [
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
      value: (
        <span className={live.waiting > 0 ? "text-amber-700" : undefined}>{formatChatbotNumber(live.waiting)}건</span>
      ),
      description:
        live.waiting > 0
          ? `최장 ${formatChatbotSeconds(live.longestWaitingSeconds)}${liveStale ? " · 갱신 실패" : ""}`
          : liveStale
            ? "갱신 실패"
            : "30초마다 갱신",
    },
  ];

  return <DashboardSummary label="병의원 챗봇 현황 요약" loading={loading} items={items} />;
}
