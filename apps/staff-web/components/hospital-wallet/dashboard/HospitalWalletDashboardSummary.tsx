import { formatWalletDashboardPoints, type WalletDashboardOverview } from "@/lib/hospital-wallet/dashboard";
import { ArrowDownToLine, ArrowUpFromLine, RotateCcw, Wallet } from "@beaulab/ui-admin";
import { SummaryCardsGrid, SummaryCountCard } from "@/components/common/SummaryCountCard";

type HospitalWalletDashboardSummaryProps = {
  overview: WalletDashboardOverview | null;
  loading?: boolean;
};

export function HospitalWalletDashboardSummary({ overview, loading = false }: HospitalWalletDashboardSummaryProps) {
  const year = overview?.year ?? new Date().getFullYear();
  const summaryItems = [
    {
      key: "charged",
      label: `${year}년도 입금액`,
      value: overview?.annual.chargedPoints ?? "-",
      icon: ArrowDownToLine,
    },
    {
      key: "used",
      label: `${year}년도 사용액`,
      value: overview?.annual.usedPoints ?? "-",
      icon: ArrowUpFromLine,
    },
    {
      key: "refunded",
      label: `${year}년도 환불액`,
      value: overview?.annual.refundedPoints ?? "-",
      icon: RotateCcw,
    },
    {
      key: "balance",
      label: "총 잔여 포인트",
      value: overview?.balances.totalPoints ?? "-",
      icon: Wallet,
    },
  ];

  return (
    <SummaryCardsGrid
      variant="board"
      aria-label="충전금 현황 요약"
      aria-busy={loading}
      className="grid-cols-1 rounded-lg border border-gray-200 md:grid-cols-2 xl:grid-cols-4"
    >
      {summaryItems.map((item) => (
        <div key={item.key} className="min-w-0 bg-white [&_strong]:min-w-0 [&_strong]:break-all">
          <SummaryCountCard
            layout="board"
            label={item.label}
            value={item.value}
            unit="P"
            icon={item.icon}
            loading={loading && !overview}
          />
          {item.key === "balance" ? (
            <div className="flex flex-wrap gap-x-3 gap-y-1 px-6 pb-4 pl-12 text-xs text-gray-500">
              <span>충전(유상) {overview ? formatWalletDashboardPoints(overview.balances.paidPoints) : "-"}</span>
              <span>서비스(무상) {overview ? formatWalletDashboardPoints(overview.balances.servicePoints) : "-"}</span>
            </div>
          ) : null}
        </div>
      ))}
    </SummaryCardsGrid>
  );
}
