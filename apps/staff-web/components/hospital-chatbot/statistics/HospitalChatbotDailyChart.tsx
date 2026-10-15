import { DoubleBarChart, SpinnerBlock } from "@beaulab/ui-admin";

import { HospitalChatbotStatisticsSection } from "./HospitalChatbotStatisticsSection";
import { CHATBOT_STATISTICS_SEGMENTS, type ChatbotStatisticsDailyItem } from "@/lib/hospital-chatbot/statistics";

type HospitalChatbotDailyChartProps = {
  items: ChatbotStatisticsDailyItem[];
  loading?: boolean;
};

/** "10/02". 30일이면 날짜만으로 충분하고, 연도는 기간 필터가 말해 준다. */
function shortDate(value: string): string {
  const [, month, day] = value.split("-");
  return month && day ? `${Number(month)}/${day}` : value;
}

export function HospitalChatbotDailyChart({ items, loading = false }: HospitalChatbotDailyChartProps) {
  const series = CHATBOT_STATISTICS_SEGMENTS.map((segment) => ({
    name: segment.label,
    data: items.map((item) => item[segment.key]),
  }));
  const total = items.reduce((sum, item) => sum + item.ended + item.timedOut + item.userCanceled + item.active, 0);

  return (
    <HospitalChatbotStatisticsSection
      title="일별 상담 요청"
      loading={loading}
      action={<span className="text-xs text-gray-400">총 {total.toLocaleString("ko-KR")}건</span>}
    >
      <div className="min-w-0 flex-1 px-4 pt-4 pb-3">
        {loading && items.length === 0 ? (
          <SpinnerBlock className="h-[308px]" label="일별 요청을 불러오는 중" />
        ) : total === 0 ? (
          <p className="flex h-[308px] items-center justify-center text-sm text-gray-400">
            이 기간에 상담 요청이 없습니다.
          </p>
        ) : (
          <DoubleBarChart
            stacked
            sharedTooltip
            showLegend
            tooltipTotalLabel="총 요청"
            minWidth={0}
            columnWidth="60%"
            borderRadius={3}
            categories={items.map((item) => shortDate(item.date))}
            series={series}
            colors={CHATBOT_STATISTICS_SEGMENTS.map((segment) => segment.color)}
            height={308}
            xAxisTickAmount={7}
            tooltipLabels={items.map((item) => item.date)}
            valueFormatter={(value) => `${value}건`}
            axisValueFormatter={(value) => (Number.isInteger(value) ? value.toLocaleString("ko-KR") : "")}
          />
        )}
      </div>
    </HospitalChatbotStatisticsSection>
  );
}
