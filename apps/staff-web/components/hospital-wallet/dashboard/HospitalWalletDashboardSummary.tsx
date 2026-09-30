import { formatWalletDashboardPoints, type WalletDashboardOverview } from "@/lib/hospital-wallet/dashboard";
import { DashboardSummary } from "@/components/common/DashboardSummary";

type HospitalWalletDashboardSummaryProps = {
  overview: WalletDashboardOverview | null;
  loading?: boolean;
};

export function HospitalWalletDashboardSummary({ overview, loading = false }: HospitalWalletDashboardSummaryProps) {
  if (!overview) {
    return (
      <DashboardSummary
        label="충전금 현황 요약"
        loading={loading}
        items={[
          `${new Date().getFullYear()}년도 입금액`,
          `${new Date().getFullYear()}년도 사용액`,
          `${new Date().getFullYear()}년도 환불액`,
          "총 잔여 포인트",
        ].map((label, index) => ({
          label,
          value: "-",
          description:
            index === 3 ? (
              <div className="flex flex-col gap-1">
                <span>충전(유상) -</span>
                <span>서비스(무상) -</span>
              </div>
            ) : undefined,
        }))}
      />
    );
  }
  const summaryItems = [
    {
      label: `${overview.year}년도 입금액`,
      value: overview.annual.chargedPoints,
    },
    {
      label: `${overview.year}년도 사용액`,
      value: overview.annual.usedPoints,
    },
    {
      label: `${overview.year}년도 환불액`,
      value: overview.annual.refundedPoints,
    },
  ];

  return (
    <DashboardSummary
      label="충전금 현황 요약"
      items={[
        ...summaryItems.map((item) => ({ ...item, value: formatWalletDashboardPoints(item.value) })),
        {
          label: "총 잔여 포인트",
          value: formatWalletDashboardPoints(overview.balances.totalPoints),
          description: (
            <div className="flex flex-col items-start gap-1">
              <span>충전(유상) {formatWalletDashboardPoints(overview.balances.paidPoints)}</span>
              <span>서비스(무상) {formatWalletDashboardPoints(overview.balances.servicePoints)}</span>
            </div>
          ),
        },
      ]}
    />
  );
}
