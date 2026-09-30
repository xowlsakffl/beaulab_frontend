import type { ReactNode } from "react";

export type DashboardSummaryItem = {
  label: string;
  value: ReactNode;
  description?: ReactNode;
};

export function DashboardSummary({
  items,
  label,
  loading = false,
}: {
  items: DashboardSummaryItem[];
  label: string;
  loading?: boolean;
}) {
  return (
    <section
      aria-label={label}
      aria-busy={loading}
      className="grid gap-px overflow-hidden rounded-xl bg-gray-200 ring-1 ring-gray-200 md:grid-cols-2 xl:grid-cols-4"
    >
      {items.map((item) => (
        <div key={item.label} className="flex min-h-28 min-w-0 flex-col justify-center bg-white px-6 py-5">
          <span className="text-sm font-medium text-gray-600">{item.label}</span>
          <strong className="mt-3 text-2xl font-semibold break-words text-gray-900 tabular-nums">{item.value}</strong>
          {item.description ? <div className="mt-2 text-xs text-gray-500">{item.description}</div> : null}
        </div>
      ))}
    </section>
  );
}
