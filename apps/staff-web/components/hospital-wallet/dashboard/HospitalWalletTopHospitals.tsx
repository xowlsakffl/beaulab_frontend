"use client";

import React from "react";
import type { DateRange } from "react-day-picker";
import {
  Card,
  DateRangeFilterDropdown,
  HorizontalGroupedBarChart,
  SegmentedTabs,
  Spinner,
  SpinnerBlock,
} from "@beaulab/ui-admin";

import { useHospitalWalletTopHospitals } from "@/hooks/hospital-wallet/useHospitalWalletTopHospitals";
import {
  WALLET_DASHBOARD_BALANCE_TYPES,
  WALLET_DASHBOARD_CHART_COLORS,
  WALLET_DASHBOARD_DATE_PRESETS,
  buildWalletDashboardDateRange,
  formatWalletDashboardCompactPoints,
  formatWalletDashboardPoints,
  mapWalletDashboardDateRange,
  type WalletDashboardBalanceType,
  type WalletDashboardDatePresetKey,
} from "@/lib/hospital-wallet/dashboard";

export function HospitalWalletTopHospitals() {
  const [balanceType, setBalanceType] = React.useState<WalletDashboardBalanceType>("ALL");
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>();
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);
  const dates = React.useMemo(() => mapWalletDashboardDateRange(dateRange), [dateRange]);
  const { rows, loading, refreshing, error } = useHospitalWalletTopHospitals({
    balanceType,
    startDate: dates.startDate || undefined,
    endDate: dates.endDate || undefined,
  });

  const chart = React.useMemo(
    () => (
      <HorizontalGroupedBarChart
        categories={rows.map((row) => `${row.rank}. ${row.hospitalName}`)}
        series={[{ name: "소진 포인트", data: rows.map((row) => row.usedPoints) }]}
        colors={[WALLET_DASHBOARD_CHART_COLORS[3]]}
        height={320}
        minWidth={0}
        barHeight="28%"
        valueFormatter={formatWalletDashboardPoints}
        axisValueFormatter={formatWalletDashboardCompactPoints}
      />
    ),
    [rows],
  );

  React.useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (!datePickerRef.current?.contains(event.target as Node)) setDatePickerOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const applyPreset = (preset: WalletDashboardDatePresetKey) => {
    setDateRange(buildWalletDashboardDateRange(preset));
    setDatePickerOpen(false);
  };

  return (
    <Card className="min-w-0 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-gray-900">충전금 사용 상위 병의원</h2>
          <span className="text-xs text-gray-500">단위: P</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs
            variant="segmented"
            items={WALLET_DASHBOARD_BALANCE_TYPES}
            value={balanceType}
            onValueChange={setBalanceType}
            className="h-8 w-[196px] rounded-md border border-gray-200 p-0.5 max-sm:w-full"
            tabClassName="h-full min-h-0 rounded px-3 py-0 text-[13px]"
            activeTabClassName="bg-brand-500 text-white shadow-sm"
            inactiveTabClassName="text-gray-500 hover:text-brand-500"
          />
          <div className="w-[250px] max-sm:w-full">
            <DateRangeFilterDropdown
              label="기간"
              hideLabel
              value={dates.label}
              selected={dateRange}
              isOpen={datePickerOpen}
              containerRef={datePickerRef}
              presetOptions={WALLET_DASHBOARD_DATE_PRESETS}
              onToggleOpen={() => setDatePickerOpen((current) => !current)}
              onSelect={setDateRange}
              onPresetSelect={(preset) => applyPreset(preset as WalletDashboardDatePresetKey)}
              onReset={() => setDateRange(undefined)}
              onConfirm={() => setDatePickerOpen(false)}
              confirmLabel="닫기"
            />
          </div>
        </div>
      </div>

      <div className="relative h-80 min-w-0" aria-busy={loading || refreshing}>
        {loading ? (
          <SpinnerBlock className="h-full" spinnerClassName="size-8" label="충전금 사용 현황 불러오는 중" />
        ) : error ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-error-500" role="alert">
            {error}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            선택한 기간의 소진 내역이 없습니다.
          </div>
        ) : (
          chart
        )}
        {refreshing ? (
          <div className="pointer-events-none absolute top-2 right-3 flex items-center gap-1.5 rounded bg-white/95 px-2 py-1 text-xs text-gray-500">
            <Spinner className="size-3.5" label="충전금 사용 현황 갱신 중" />
            <span aria-hidden="true">갱신 중</span>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
