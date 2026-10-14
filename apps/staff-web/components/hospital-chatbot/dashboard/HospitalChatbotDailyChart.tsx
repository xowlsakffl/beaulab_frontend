import { DoubleBarChart, SpinnerBlock } from "@beaulab/ui-admin";

import { DashboardCard } from "@/components/common/DashboardCard";
import { CHATBOT_DASHBOARD_SEGMENTS, type ChatbotDashboardDailyItem } from "@/lib/hospital-chatbot/dashboard";

type HospitalChatbotDailyChartProps = {
  items: ChatbotDashboardDailyItem[];
  loading?: boolean;
};

/** "10/02". 30일이면 날짜만으로 충분하고, 연도는 기간 필터가 말해 준다. */
function shortDate(value: string): string {
  const [, month, day] = value.split("-");
  return month && day ? `${Number(month)}/${day}` : value;
}

export function HospitalChatbotDailyChart({ items, loading = false }: HospitalChatbotDailyChartProps) {
  const series = CHATBOT_DASHBOARD_SEGMENTS.map((segment) => ({
    name: segment.label,
    data: items.map((item) => item[segment.key]),
  }));
  const total = items.reduce((sum, item) => sum + item.ended + item.timedOut + item.userCanceled + item.active, 0);

  return (
    <DashboardCard
      title="일별 상담 요청"
      description="결과별로 쌓았습니다. 주황이 늘어나는 날이 상담원이 모자란 날입니다."
      loading={loading}
    >
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {CHATBOT_DASHBOARD_SEGMENTS.map((segment) => (
          <span key={segment.key} className="inline-flex items-center gap-2 text-xs font-medium text-gray-600">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: segment.color }} />
            {segment.label}
          </span>
        ))}
      </div>
      <div className="mt-2">
        {loading && items.length === 0 ? (
          <SpinnerBlock className="min-h-[300px]" label="일별 요청을 불러오는 중" />
        ) : total === 0 ? (
          <p className="flex min-h-[300px] items-center justify-center text-sm text-gray-400">
            이 기간에 상담 요청이 없습니다.
          </p>
        ) : (
          <DoubleBarChart
            stacked
            categories={items.map((item) => shortDate(item.date))}
            series={series}
            colors={CHATBOT_DASHBOARD_SEGMENTS.map((segment) => segment.color)}
            minWidth={0}
            xAxisTickAmount={7}
            tooltipLabels={items.map((item) => item.date)}
            valueFormatter={(value) => `${value}건`}
          />
        )}
      </div>
    </DashboardCard>
  );
}
