"use client";

import { useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { Button, DateRangeFilterDropdown, RefreshCw, SegmentedTabs, SpinnerBlock } from "@beaulab/ui-admin";
import { ListBoard } from "@/components/common/ListBoard";
import { useDashboardSection } from "@/hooks/dashboard/useDashboardSection";
import { formatKoreaDate, formatKoreaDateTime } from "@/lib/common/date-time";
import { formatLocalDate } from "@/lib/common/date-range-filter";
import type { DashboardMetrics, DashboardWork } from "@/lib/dashboard/types";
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
  const [range, setRange] = useState(() => presetRange(7));
  const [draftRange, setDraftRange] = useState<DateRange | undefined>(range);
  const [dateOpen, setDateOpen] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);
  const startDate = formatLocalDate(range.from);
  const endDate = formatLocalDate(range.to);
  const work = useDashboardSection<DashboardWork>("work");
  const metrics = useDashboardSection<DashboardMetrics>("metrics", startDate, endDate);
  const metricsPanel = useMemo(
    () => (metrics.data ? <DashboardMetricsPanel data={metrics.data} /> : null),
    [metrics.data],
  );
  const busy = work.loading || metrics.loading || work.refreshing || metrics.refreshing;
  const applyRange = (next?: DateRange) => {
    setDraftRange(next);
    setDateError(null);
    if (!next?.from || !next.to) return;
    if (formatLocalDate(next.to) > formatKoreaDate(new Date().toISOString())) {
      setDateError("오늘 이후의 날짜는 조회할 수 없습니다.");
      return;
    }
    if (Math.round((next.to.getTime() - next.from.getTime()) / 86_400_000) > 92) {
      setDateError("조회 기간은 최대 93일까지 선택할 수 있습니다.");
      return;
    }
    setRange({ from: next.from, to: next.to });
  };
  const resetRange = () => applyRange(presetRange(7));
  const selectedPreset = [1, 7, 30].find((days) => {
    const preset = presetRange(days);
    return formatLocalDate(preset.from) === startDate && formatLocalDate(preset.to) === endDate;
  });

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
        className={`grid min-w-0 gap-4 ${metrics.data?.wallet ? "@min-[920px]/dashboard:grid-cols-[minmax(0,1fr)_320px] @min-[1400px]/dashboard:grid-cols-[minmax(0,1fr)_380px]" : ""}`}
      >
        <ListBoard
          className="flex h-[540px] flex-col"
          role="region"
          aria-label="기간별 운영 현황"
          aria-busy={metrics.loading || metrics.refreshing}
        >
          <div className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-sm font-semibold text-gray-800">운영 현황</h2>
              {metrics.refreshing ? <span className="text-xs text-gray-400">갱신 중</span> : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedTabs
                variant="brand"
                value={selectedPreset?.toString()}
                items={[
                  { value: "1", label: "오늘" },
                  { value: "7", label: "7일" },
                  { value: "30", label: "30일" },
                ]}
                className="w-[168px]"
                onValueChange={(value) => {
                  applyRange(presetRange(Number(value)));
                  setDateOpen(false);
                }}
              />
              <div className="w-[240px] max-w-full">
                <DateRangeFilterDropdown
                  label="조회기간"
                  hideLabel
                  value={`${startDate} ~ ${endDate}`}
                  selected={draftRange}
                  isOpen={dateOpen}
                  onToggleOpen={() => {
                    setDateOpen(!dateOpen);
                    setDraftRange(range);
                    setDateError(null);
                  }}
                  onSelect={applyRange}
                  onConfirm={() => {
                    setDateOpen(false);
                    setDraftRange(range);
                    setDateError(null);
                  }}
                  confirmLabel="닫기"
                  onReset={resetRange}
                  error={!!dateError}
                  presetOptions={[
                    { key: "1", label: "오늘" },
                    { key: "7", label: "최근 7일" },
                    { key: "30", label: "최근 30일" },
                  ]}
                  onPresetSelect={(key) => {
                    applyRange(presetRange(Number(key)));
                    setDateOpen(false);
                  }}
                />
              </div>
            </div>
          </div>
          {dateError || metrics.error ? (
            <p role="alert" className="px-5 py-3 text-xs text-error-500">
              {dateError || metrics.error}
              {metrics.error && metrics.data ? " 이전 조회 결과를 표시합니다." : ""}
            </p>
          ) : null}
          {metrics.loading ? <SpinnerBlock className="h-[320px]" label="운영 현황 불러오는 중" /> : metricsPanel}
        </ListBoard>
        {metrics.data?.wallet ? <DashboardWalletPanel data={metrics.data} refreshing={metrics.refreshing} /> : null}
      </div>
    </div>
  );
}
