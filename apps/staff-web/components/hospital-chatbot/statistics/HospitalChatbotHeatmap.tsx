import { HeatmapChart, SpinnerBlock } from "@beaulab/ui-admin";
import { HospitalChatbotStatisticsSection } from "./HospitalChatbotStatisticsSection";
import {
  CHATBOT_STATISTICS_HEAT_STEPS,
  CHATBOT_STATISTICS_WEEKDAYS,
  type ChatbotStatisticsHeatCell,
} from "@/lib/hospital-chatbot/statistics";

export function HospitalChatbotHeatmap({
  cells,
  loading = false,
}: {
  cells: ChatbotStatisticsHeatCell[];
  loading?: boolean;
}) {
  const counts = new Map(cells.map((cell) => [`${cell.dow}-${cell.hour}`, cell.count]));
  const series = CHATBOT_STATISTICS_WEEKDAYS.map((name, index) => ({
    name,
    data: Array.from({ length: 24 }, (_, hour) => ({
      x: `${hour}시`,
      y: counts.get(`${index + 1}-${hour}`) ?? 0,
    })),
  })).reverse();

  return (
    <HospitalChatbotStatisticsSection
      title="요일 × 시간대"
      loading={loading}
      action={<span className="text-xs text-gray-400">단위: 건</span>}
    >
      <div className="min-w-0 flex-1 px-4 pt-4 pb-3">
        <div className="flex min-h-5 flex-wrap items-center gap-2 text-xs text-gray-500">
          <span>적음</span>
          {CHATBOT_STATISTICS_HEAT_STEPS.map((color) => (
            <span key={color} className="size-3 rounded-sm" style={{ backgroundColor: color }} />
          ))}
          <span>많음</span>
        </div>
        {loading ? (
          <SpinnerBlock className="h-[280px]" label="시간대별 요청 불러오는 중" />
        ) : (
          <div role="img" aria-label="요일과 시간대별 상담 요청 수" className="mt-2 min-w-0">
            <HeatmapChart
              series={series}
              colors={CHATBOT_STATISTICS_HEAT_STEPS}
              categoryLabelFormatter={(value) => (Number.parseInt(value, 10) % 3 === 0 ? value : "")}
              tooltipLabelFormatter={(day, hour) => `${day}요일 ${hour}`}
              valueFormatter={(value) => `${value.toLocaleString("ko-KR")}건`}
            />
          </div>
        )}
      </div>
    </HospitalChatbotStatisticsSection>
  );
}
