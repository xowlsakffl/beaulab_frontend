"use client";

import { useRouter } from "next/navigation";
import { Database, DoubleBarChart, MessagesSquare, Sparkles, type LucideIcon } from "@beaulab/ui-admin";
import { SummaryCardsGrid, SummaryCountCard } from "@/components/common/SummaryCountCard";
import type { DashboardMetric, DashboardMetrics } from "@/lib/dashboard/types";

type ApplicationKey = Exclude<DashboardMetric["key"], "members">;
const icons: Record<ApplicationKey, LucideIcon> = {
  events: Database,
  remote: MessagesSquare,
  models: Sparkles,
};
const colors: Record<ApplicationKey, string> = {
  events: "#F580AB",
  remote: "#C23365",
  models: "#FFBCD3",
};
const count = (value: number) => `${value.toLocaleString("ko-KR")}건`;

export function DashboardMetricsPanel({ data }: { data: DashboardMetrics }) {
  const router = useRouter();
  const applications = data.metrics.filter(
    (item): item is DashboardMetric & { key: ApplicationKey } => item.key !== "members",
  );
  const maxDailyCount = Math.max(0, ...applications.flatMap((item) => item.values));
  const rawStep = Math.max(1, maxDailyCount / 4);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const yAxisStepSize = Math.ceil(([1, 2, 2.5, 5, 10].find((step) => step * magnitude >= rawStep) ?? 10) * magnitude);
  const yAxisMax = maxDailyCount
    ? Math.ceil((maxDailyCount + yAxisStepSize * 0.15) / yAxisStepSize) * yAxisStepSize
    : 1;
  const total = applications.reduce((sum, item) => sum + item.total, 0);
  return (
    <div className="@container/dashboard-metrics flex min-h-0 flex-1 flex-col">
      {applications.length ? (
        <SummaryCardsGrid
          variant="board"
          className={`shrink-0 rounded-t-none [&>button]:px-4 ${
            applications.length === 3
              ? "grid-cols-1 sm:grid-cols-3"
              : applications.length === 2
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1"
          }`}
        >
          {applications.map((item) => (
            <SummaryCountCard
              key={item.key}
              layout="board"
              label={item.label}
              value={item.total}
              unit="건"
              icon={icons[item.key]}
              onClick={() => router.push(item.href)}
            />
          ))}
        </SummaryCardsGrid>
      ) : null}
      <div
        className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-brand-500"
        tabIndex={0}
        role="region"
        aria-label="운영 지표"
      >
        {applications.length ? (
          <section
            aria-label="일별 상담신청 접수"
            className="flex h-full min-h-[320px] min-w-0 flex-col px-4 pt-4 pb-3"
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex items-baseline gap-2">
                <h3 className="text-sm font-semibold text-gray-800">일별 상담신청 접수</h3>
                <span className="text-xs text-gray-400">총 {count(total)}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {applications.map((item) => (
                  <span key={item.key} className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                    <span className="size-2 rounded-sm" style={{ backgroundColor: colors[item.key] }} />
                    {item.label.replace(" 접수", "")}
                  </span>
                ))}
              </div>
            </div>
            <div
              role="img"
              aria-label={applications.map((item) => `${item.label} ${count(item.total)}`).join(", ")}
              className="relative mt-2 min-h-0 min-w-0 flex-1"
            >
              <DoubleBarChart
                categories={data.dates.map((date) => date.slice(5).replace("-", "/"))}
                tooltipLabels={data.dates}
                series={applications.map((item) => ({ name: item.label, data: item.values }))}
                colors={applications.map((item) => colors[item.key])}
                height="100%"
                minWidth={0}
                columnWidth={data.dates.length <= 7 ? "12px" : "78%"}
                borderRadius={2}
                hideZeroBarsWhenGrouped
                sharedTooltip
                xAxisTickAmount={Math.min(7, data.dates.length)}
                yAxisStepSize={yAxisStepSize}
                yAxisMax={yAxisMax}
                axisValueFormatter={(value) => (Number.isInteger(value) ? value.toLocaleString("ko-KR") : "")}
                valueFormatter={count}
              />
              {total === 0 ? (
                <div className="pointer-events-none absolute inset-x-6 top-1/2 flex -translate-y-1/2 justify-center">
                  <p className="bg-white/95 px-3 py-2 text-center text-sm text-gray-400">
                    선택한 기간에 접수된 상담이 없습니다.
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}
        {!applications.length ? (
          <p className="px-5 py-10 text-center text-sm text-gray-400">조회할 수 있는 운영 지표가 없습니다.</p>
        ) : null}
      </div>
    </div>
  );
}
