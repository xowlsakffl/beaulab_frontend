import { DoubleBarChart, SpinnerBlock } from "@beaulab/ui-admin";
import { DashboardCard } from "@/components/common/DashboardCard";

import {
  WALLET_DASHBOARD_CHART_COLORS,
  formatWalletDashboardCompactPoints,
  formatWalletDashboardPoints,
  type WalletDashboardMonthlyItem,
} from "@/lib/hospital-wallet/dashboard";

type HospitalWalletMonthlyChartProps = {
  items: WalletDashboardMonthlyItem[];
  loading?: boolean;
};

const MONTHLY_CHART_COLORS = WALLET_DASHBOARD_CHART_COLORS.slice(0, 5);

export function HospitalWalletMonthlyChart({ items, loading = false }: HospitalWalletMonthlyChartProps) {
  const series = [
    { name: "서비스 적립", data: items.map((item) => item.serviceGrantedPoints) },
    { name: "서비스 회수", data: items.map((item) => item.serviceReclaimedPoints) },
    { name: "충전", data: items.map((item) => item.chargedPoints) },
    { name: "소진", data: items.map((item) => item.usedPoints) },
    { name: "환불", data: items.map((item) => item.refundedPoints) },
  ];
  const maximumPoints = Math.max(0, ...series.flatMap((item) => item.data));
  const yAxisStepSize = maximumPoints >= 10_000_000 && maximumPoints < 100_000_000 ? 5_000_000 : undefined;

  return (
    <DashboardCard
      title="월별 충전금 추이"
      loading={loading}
      action={<span className="text-xs text-gray-500">단위: P</span>}
    >
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {series.map((item, index) => (
          <span key={item.name} className="inline-flex items-center gap-2 text-xs font-medium text-gray-600">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: MONTHLY_CHART_COLORS[index] }} />
            {item.name}
          </span>
        ))}
      </div>
      {loading ? (
        <SpinnerBlock className="h-[360px]" label="충전금 추이를 불러오는 중" />
      ) : (
        <DoubleBarChart
          categories={items.map((item) => item.month.slice(2))}
          series={series}
          colors={MONTHLY_CHART_COLORS}
          height={360}
          minWidth={760}
          yAxisStepSize={yAxisStepSize}
          valueFormatter={formatWalletDashboardPoints}
          axisValueFormatter={formatWalletDashboardCompactPoints}
        />
      )}
    </DashboardCard>
  );
}
