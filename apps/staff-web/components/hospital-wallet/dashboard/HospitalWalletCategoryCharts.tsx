import { PieChartFour, SpinnerBlock } from "@beaulab/ui-admin";
import { DashboardCard } from "@/components/common/DashboardCard";

import { WALLET_DASHBOARD_CHART_COLORS, type WalletDashboardCategoryShare } from "@/lib/hospital-wallet/dashboard";

type CategoryShareCardProps = {
  title: string;
  items: WalletDashboardCategoryShare[];
  loading?: boolean;
};

function CategoryShareCard({ title, items, loading = false }: CategoryShareCardProps) {
  return (
    <DashboardCard title={title} loading={loading} action={<span className="text-xs text-gray-500">단위: 건</span>}>
      {loading ? (
        <SpinnerBlock className="h-[336px]" label={`${title}를 불러오는 중`} />
      ) : (
        <PieChartFour
          labels={items.map((item) => item.categoryName)}
          series={items.map((item) => item.applicationCount)}
          colors={WALLET_DASHBOARD_CHART_COLORS}
          height={336}
          valueFormatter={(value) => `${Math.trunc(value).toLocaleString("ko-KR")}건`}
        />
      )}
    </DashboardCard>
  );
}

type HospitalWalletCategoryChartsProps = {
  surgery: WalletDashboardCategoryShare[];
  treatment: WalletDashboardCategoryShare[];
  loading?: boolean;
};

export function HospitalWalletCategoryCharts({
  surgery,
  treatment,
  loading = false,
}: HospitalWalletCategoryChartsProps) {
  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <CategoryShareCard title="성형DB 부위별 비율" items={surgery} loading={loading} />
      <CategoryShareCard title="시술DB 부위별 비율" items={treatment} loading={loading} />
    </div>
  );
}
