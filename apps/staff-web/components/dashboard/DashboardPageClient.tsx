"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { hasPermission } from "@beaulab/auth";
import { Button, RefreshCw, SegmentedTabs, SpinnerBlock } from "@beaulab/ui-admin";
import { ListBoard } from "@/components/common/ListBoard";
import { useDashboardSection } from "@/hooks/dashboard/useDashboardSection";
import { getSession, subscribeStaffSession } from "@/lib/common/auth/session";
import { formatKoreaDate, formatKoreaDateTime } from "@/lib/common/date-time";
import { formatLocalDate } from "@/lib/common/date-range-filter";
import type { DashboardMetrics, DashboardWallet, DashboardWork } from "@/lib/dashboard/types";
import { HOSPITAL_WALLET_PERMISSIONS } from "@/lib/hospital-wallet/permissions";
import { DashboardMetricsPanel } from "./DashboardMetricsPanel";
import { DashboardWorkPanel } from "./DashboardWorkPanel";
import { DashboardConsultationsPanel } from "./DashboardConsultationsPanel";
import { DashboardWalletPanel } from "./DashboardWalletPanel";

function presetRange(days: number): { from: Date; to: Date } {
  const to = new Date(`${formatKoreaDate(new Date().toISOString())}T00:00:00`);
  const from = new Date(to);
  from.setDate(from.getDate() - days + 1);
  return { from, to };
}

export function DashboardPageClient() {
  const session = useSyncExternalStore(subscribeStaffSession, getSession, () => null);
  const canViewWallet = hasPermission(session?.auth, HOSPITAL_WALLET_PERMISSIONS.dashboardShow);
  const [periodDays, setPeriodDays] = useState(7);
  const range = presetRange(periodDays);
  const startDate = formatLocalDate(range.from);
  const endDate = formatLocalDate(range.to);
  const work = useDashboardSection<DashboardWork>("work");
  const metrics = useDashboardSection<DashboardMetrics>("metrics", startDate, endDate);
  const wallet = useDashboardSection<DashboardWallet>("wallet");
  const metricsPanel = useMemo(
    () => (metrics.data ? <DashboardMetricsPanel data={metrics.data} /> : null),
    [metrics.data],
  );
  const busy =
    work.loading || metrics.loading || wallet.loading || work.refreshing || metrics.refreshing || wallet.refreshing;
  const showWallet = canViewWallet && (wallet.loading || !!wallet.error || !!wallet.data?.wallet);

  return (
    <div className="@container/dashboard space-y-4">
      <div
        className={`grid min-w-0 gap-4 ${work.data?.consultations ? "@min-[920px]/dashboard:grid-cols-[minmax(0,1fr)_320px] @min-[1400px]/dashboard:grid-cols-[minmax(0,1fr)_380px]" : ""}`}
      >
        <ListBoard className="flex h-[540px] flex-col overflow-hidden" role="region" aria-label="현재 업무 현황">
          <div className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-sm font-semibold text-gray-800">현재 업무 현황</h2>
              {work.data ? (
                <span className="text-xs text-gray-400">{formatKoreaDateTime(work.data.as_of)} 기준</span>
              ) : null}
            </div>
            <Button
              variant="outline"
              size="icon"
              className="size-8 p-0"
              title="대시보드 새로고침"
              aria-label="대시보드 새로고침"
              disabled={busy}
              onClick={() => {
                work.refresh();
                metrics.refresh();
                wallet.refresh();
              }}
            >
              <RefreshCw className={`size-3.5 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />
            </Button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col" aria-busy={work.loading || work.refreshing}>
            {work.error ? (
              <p role="alert" className="px-5 py-3 text-xs text-error-500">
                {work.error}
                {work.data ? " 이전 조회 결과를 표시합니다." : ""}
              </p>
            ) : null}
            {work.loading ? (
              <SpinnerBlock className="h-[432px]" label="처리 업무 불러오는 중" />
            ) : work.data ? (
              <DashboardWorkPanel data={work.data} />
            ) : null}
          </div>
        </ListBoard>
        {work.data?.consultations ? (
          <DashboardConsultationsPanel
            chat={work.data.consultations}
            asOf={work.data.as_of}
            refreshing={work.refreshing}
          />
        ) : null}
      </div>
      <div
        className={`grid min-w-0 gap-4 ${showWallet ? "@min-[920px]/dashboard:grid-cols-[minmax(0,1fr)_320px] @min-[1400px]/dashboard:grid-cols-[minmax(0,1fr)_380px]" : ""}`}
      >
        <ListBoard
          className="flex h-[540px] flex-col"
          role="region"
          aria-label="운영 현황"
          aria-busy={metrics.loading || metrics.refreshing}
        >
          <div className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-sm font-semibold text-gray-800">운영 현황</h2>
              {metrics.refreshing ? <span className="text-xs text-gray-400">갱신 중</span> : null}
            </div>
            <SegmentedTabs
              variant="brand"
              value={String(periodDays)}
              items={[
                { value: "1", label: "오늘" },
                { value: "7", label: "7일" },
                { value: "30", label: "30일" },
              ]}
              className="w-[168px]"
              onValueChange={(value) => setPeriodDays(Number(value))}
            />
          </div>
          {metrics.error ? (
            <p role="alert" className="px-5 py-3 text-xs text-error-500">
              {metrics.error}
              {metrics.data ? " 이전 조회 결과를 표시합니다." : ""}
            </p>
          ) : null}
          {metrics.loading ? <SpinnerBlock className="min-h-0 flex-1" label="운영 현황 불러오는 중" /> : metricsPanel}
        </ListBoard>
        {showWallet ? (
          <DashboardWalletPanel
            data={wallet.data}
            loading={wallet.loading}
            refreshing={wallet.refreshing}
            error={wallet.error}
          />
        ) : null}
      </div>
    </div>
  );
}
