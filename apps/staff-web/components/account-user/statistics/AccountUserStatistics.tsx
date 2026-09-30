"use client";

import { useEffect, useState } from "react";
import { SignupChannelLabel } from "../SignupChannelLabel";
import { ArrowDownRight, ArrowUpRight, LineChartOne, SpinnerBlock } from "@beaulab/ui-admin";
import { DashboardSummary } from "@/components/common/DashboardSummary";
import { DashboardCard } from "@/components/common/DashboardCard";
import { isApiSuccess } from "@beaulab/types";
import { api } from "@/lib/common/api";
import {
  formatChange,
  orderStatisticsChannels,
  type StatisticsSummary,
  type StatisticsChannels,
  type StatisticsVisits,
} from "@/lib/account-user/statistics";

function useStatistics<T>(path: string) {
  const [state, setState] = useState<{ path: string; data: T | null; loading: boolean; error: string | null }>({
    path,
    data: null,
    loading: true,
    error: null,
  });
  if (state.path !== path) {
    setState({ path, data: null, loading: true, error: null });
  }
  useEffect(() => {
    const controller = new AbortController();
    void api
      .get<T>(path, undefined, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(response.error.message);
        setState({ path, data: response.data, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setState({
            path,
            data: null,
            loading: false,
            error: error instanceof Error ? error.message : "통계를 불러오지 못했습니다.",
          });
      });
    return () => controller.abort();
  }, [path]);
  return state;
}

function Change({ value, label }: { value: number | null; label: string }) {
  const Icon = value !== null && value > 0 ? ArrowUpRight : value !== null && value < 0 ? ArrowDownRight : null;
  return (
    <div className="flex flex-wrap items-center gap-1 text-xs">
      <span
        className={`inline-flex items-center gap-1 font-medium ${value !== null && value > 0 ? "text-emerald-600" : value !== null && value < 0 ? "text-red-600" : "text-gray-500"}`}
      >
        {Icon ? <Icon className="size-3.5" aria-hidden="true" /> : null}
        {formatChange(value)}
      </span>
      {value !== null ? <span className="text-gray-400">{label}</span> : null}
    </div>
  );
}

const channelColors: Record<string, string> = {
  KAKAO: "bg-amber-400",
  NAVER: "bg-emerald-500",
  GOOGLE: "bg-blue-500",
  INSTAGRAM: "bg-rose-500",
  APPLE: "bg-gray-800",
  FACEBOOK: "bg-blue-500",
  EMAIL: "bg-brand-400",
  EMAIL_NO_CONTACT: "bg-gray-400",
  UNKNOWN: "bg-gray-300",
};

export default function AccountUserStatistics() {
  const [period, setPeriod] = useState<"daily" | "monthly">("daily");
  const summary = useStatistics<StatisticsSummary>("/users/statistics/summary");
  const channels = useStatistics<StatisticsChannels>("/users/statistics/channels");
  const visits = useStatistics<StatisticsVisits>(`/users/statistics/visits?period=${period}`);
  const date = summary.data
    ? new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).format(
        new Date(summary.data.as_of),
      )
    : "";
  const cards = [
    {
      label: `오늘 방문자${date ? ` (${date})` : ""}`,
      value: summary.data?.today_visits.value,
      percent: summary.data?.today_visits.change_percent,
      comparison: "어제 같은 시각 대비",
      empty: summary.data && !summary.data.has_visits,
    },
    {
      label: "이번달 방문자",
      value: summary.data?.month_visits.value,
      percent: summary.data?.month_visits.change_percent,
      comparison: "지난달 같은 기간 대비",
      empty: summary.data && !summary.data.has_visits,
    },
    {
      label: "총 가입자 수",
      value: summary.data?.total_members.value,
      increase: summary.data?.total_members.increase,
      empty: summary.data && !summary.data.has_members,
    },
    {
      label: "오늘 신규 가입",
      value: summary.data?.today_signups.value,
      percent: summary.data?.today_signups.change_percent,
      comparison: "어제 같은 시각 대비",
      empty: summary.data && !summary.data.has_members,
    },
  ];
  const channelItems = orderStatisticsChannels(channels.data?.items ?? []);
  const maxChannel = Math.max(1, ...channelItems.map((item) => item.count));
  return (
    <div className="min-w-0 space-y-4">
      <DashboardSummary
        label="회원 현황 요약"
        loading={summary.loading}
        items={cards.map((card) => ({
          label: card.label,
          value: card.empty ? "-" : (card.value?.toLocaleString("ko-KR") ?? "-"),
          description: (
            <div className="min-h-5">
              {summary.error ? (
                <p role="alert" className="text-xs text-red-600">
                  조회하지 못했습니다.
                </p>
              ) : summary.loading ? (
                <span className="text-xs text-gray-400">불러오는 중</span>
              ) : card.empty ? (
                <p className="text-xs text-gray-500">데이터가 아직 없어요</p>
              ) : card.increase !== undefined ? (
                <p
                  className={`flex items-center gap-1 text-xs ${card.increase > 0 ? "text-emerald-600" : "text-gray-500"}`}
                >
                  {card.increase > 0 ? <ArrowUpRight aria-hidden="true" className="size-3.5" /> : null}오늘 +
                  {card.increase.toLocaleString("ko-KR")}명
                </p>
              ) : (
                <Change value={card.percent ?? null} label={card.comparison ?? ""} />
              )}
            </div>
          ),
        }))}
      />
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <DashboardCard
          title="방문자 추이"
          titleId="visits-title"
          description={period === "daily" ? "최근 30일 일별 방문자 수" : "최근 12개월 월별 방문자 수"}
          action={
            <div role="tablist" aria-label="방문자 조회 단위" className="flex gap-1 rounded-lg bg-gray-100 p-1">
              {(
                [
                  ["daily", "일별"],
                  ["monthly", "월별"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={period === value}
                  aria-controls="visit-chart"
                  id={`visit-tab-${value}`}
                  onClick={() => setPeriod(value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-brand-500 ${period === value ? "bg-white text-brand-500 shadow-sm" : "text-gray-500 hover:text-gray-800"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          }
        >
          <div
            role="tabpanel"
            id="visit-chart"
            aria-labelledby={`visit-tab-${period}`}
            className="mt-4 min-h-[300px]"
            aria-busy={visits.loading}
          >
            {visits.loading ? (
              <SpinnerBlock className="h-[300px]" label="방문자 추이를 불러오는 중" />
            ) : visits.error ? (
              <p role="alert" className="flex h-[300px] items-center justify-center text-sm text-red-600">
                방문자 추이를 불러오지 못했습니다.
              </p>
            ) : !visits.data?.has_data ? (
              <p className="flex h-[300px] items-center justify-center text-sm text-gray-500">데이터가 아직 없어요</p>
            ) : (
              <>
                <LineChartOne
                  height={300}
                  name="방문자"
                  categories={visits.data.points.map((point) => point.label)}
                  tooltipLabels={visits.data.points.map((point) => point.date)}
                  values={visits.data.points.map((point) => point.count)}
                />
                <table className="sr-only">
                  <caption>방문자 추이</caption>
                  <thead>
                    <tr>
                      <th>날짜</th>
                      <th>방문자 수</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visits.data.points.map((point) => (
                      <tr key={point.date}>
                        <th>{point.date}</th>
                        <td>{point.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </DashboardCard>
        <DashboardCard
          title="가입 경로"
          titleId="channels-title"
          loading={channels.loading}
          description={`누적 가입자 ${channels.data?.total.toLocaleString("ko-KR") ?? "-"}명 기준`}
        >
          {channels.loading ? (
            <SpinnerBlock className="h-[300px]" label="가입 경로를 불러오는 중" />
          ) : channels.error ? (
            <p role="alert" className="mt-8 text-sm text-red-600">
              가입 경로를 불러오지 못했습니다.
            </p>
          ) : !channels.data?.total ? (
            <p className="mt-8 text-sm text-gray-500">데이터가 아직 없어요</p>
          ) : (
            <ul className="mt-5 space-y-5">
              {channelItems.map((item) => (
                <li key={item.channel}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-gray-700">
                      <SignupChannelLabel channel={item.channel} label={item.label} inline />
                    </span>
                    <span className="text-gray-500 tabular-nums">
                      {item.count.toLocaleString("ko-KR")}명 · {item.percentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
                    <div
                      className={`h-full rounded-full ${channelColors[item.channel] ?? "bg-gray-400"}`}
                      style={{ width: `${(item.count / maxChannel) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>
      </div>
    </div>
  );
}
