import type { ReactNode } from "react";

export function StatisticsBar({ amount, maximum }: { amount: number; maximum: number }) {
  const percentage = maximum > 0 ? Math.min(100, Math.max(0, (amount / maximum) * 100)) : 0;

  return (
    <div className="h-2 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
      <div className="h-full rounded-full bg-brand-500" style={{ width: `${percentage}%` }} />
    </div>
  );
}

export function StatisticsBarRow({
  label,
  value,
  amount,
  maximum,
}: {
  label: ReactNode;
  value: ReactNode;
  amount: number;
  maximum: number;
}) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-xs">
        <div className="min-w-0 flex-1 font-medium text-gray-700">{label}</div>
        <div className="shrink-0 text-gray-500 tabular-nums">{value}</div>
      </div>
      <StatisticsBar amount={amount} maximum={maximum} />
    </div>
  );
}
