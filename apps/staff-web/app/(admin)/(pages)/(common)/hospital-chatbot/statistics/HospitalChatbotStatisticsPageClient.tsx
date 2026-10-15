"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { Button, DateRangeFilterDropdown, RefreshCw, SegmentedTabs } from "@beaulab/ui-admin";

import { LoadErrorState } from "@/components/common/LoadErrorState";
import { ListBoard } from "@/components/common/ListBoard";
import { HospitalChatbotDailyChart } from "@/components/hospital-chatbot/statistics/HospitalChatbotDailyChart";
import { HospitalChatbotStatisticsSummary } from "@/components/hospital-chatbot/statistics/HospitalChatbotStatisticsSummary";
import { HospitalChatbotHeatmap } from "@/components/hospital-chatbot/statistics/HospitalChatbotHeatmap";
import { HospitalChatbotTopHospitals } from "@/components/hospital-chatbot/statistics/HospitalChatbotTopHospitals";
import { HospitalChatbotTopQnas } from "@/components/hospital-chatbot/statistics/HospitalChatbotTopQnas";
import { useHospitalChatbotStatistics } from "@/hooks/hospital-chatbot/useHospitalChatbotStatistics";
import { useHospitalChatbotPermissions } from "@/hooks/hospital-chatbot/useHospitalChatbotPermissions";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import {
  STANDARD_DATE_PRESET_OPTIONS,
  buildPresetDateRange,
  formatDateRange,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import {
  CHATBOT_STATISTICS_MAX_DAYS,
  buildChatbotStatisticsQueryString,
  chatbotStatisticsQuery,
  chatbotStatisticsRangeProblem,
  defaultChatbotStatisticsRange,
  formatChatbotNumber,
  parseChatbotStatisticsRange,
  usageCollectedForPeriod,
  type ChatbotStatisticsHospitalRow,
  type ChatbotStatisticsQnaRow,
} from "@/lib/hospital-chatbot/statistics";

/** Q&A 관리 목록 검색어(`q`)의 서버 상한. HospitalChatBotQnaListForStaffRequest와 같다. */
const QNA_SEARCH_MAX_LENGTH = 100;

/**
 * 서버가 422로 막을 기간(뒤집힘·366일 초과)은 기본 30일로 되돌리고 그 사실을 알린다(§14).
 * 멀쩡한 기간은 그대로 두고 안내를 지운다.
 */
function settleRange(range: DateRange): { range: DateRange; notice: string | null } {
  const problem = chatbotStatisticsRangeProblem(range);
  if (!problem) return { range, notice: null };
  return {
    range: defaultChatbotStatisticsRange(),
    notice:
      problem === "too_long"
        ? `조회 기간은 최대 ${CHATBOT_STATISTICS_MAX_DAYS}일입니다. 기본 30일로 되돌렸습니다.`
        : "시작일이 종료일보다 늦어 기본 30일로 되돌렸습니다.",
  };
}

/**
 * 챗봇 통계(통계 PRD ADM-D01).
 *
 * 기간 하나로 서버가 화면 전체를 준다. 기간은 URL이 정본이라 새로고침·뒤로가기·링크 공유가 그대로 된다.
 * 표의 행은 상세를 여기서 펼치지 않고 Q&A 관리·상담 관리로 보낸다. 상세는 그 화면들의 일이다.
 */
export default function HospitalChatbotStatisticsPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { canViewQna, canViewConsultations } = useHospitalChatbotPermissions();

  // 첫 진입의 URL만 읽는다. 이후 되돌아오기는 useSyncCurrentPageQuery가 알려 준다.
  const initial = React.useMemo(
    () => settleRange(parseChatbotStatisticsRange(new URLSearchParams(searchParams.toString()))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [range, setRange] = React.useState<DateRange>(initial.range);
  const [draftRange, setDraftRange] = React.useState<DateRange | undefined>(initial.range);
  const [rangeNotice, setRangeNotice] = React.useState<string | null>(initial.notice);
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);

  const queryString = React.useMemo(() => buildChatbotStatisticsQueryString(range), [range]);
  const { overview, loading, refreshing, error, liveStale, refresh } = useHospitalChatbotStatistics(range);

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = settleRange(parseChatbotStatisticsRange(params));
      setRange(next.range);
      setDraftRange(next.range);
      setRangeNotice(next.notice);
    },
  });

  const applyRange = React.useCallback(
    (next: DateRange | undefined) => {
      setDatePickerOpen(false);
      // 달력에서 선택을 지우고 확인하면 아무것도 바꾸지 않는다. 라벨도 적용된 기간으로 되돌린다.
      if (!next?.from) {
        setDraftRange(range);
        return;
      }
      // 시작일만 고르고 닫으면 그날 하루를 본다.
      const settled = settleRange({ from: next.from, to: next.to ?? next.from });
      setRange(settled.range);
      setDraftRange(settled.range);
      setRangeNotice(settled.notice);
    },
    [range],
  );

  const applyPreset = React.useCallback(
    (preset: StandardDatePresetKey) => applyRange(buildPresetDateRange(preset)),
    [applyRange],
  );
  const selectedPreset = (["today", "recent7", "recent30"] as const).find(
    (preset) => formatDateRange(buildPresetDateRange(preset)) === formatDateRange(range),
  );

  const usageCollected = overview ? usageCollectedForPeriod(overview.funnel.collectedSince, overview.period.to) : false;

  const openQna = React.useCallback(
    (row: ChatbotStatisticsQnaRow) => {
      // Q&A 관리는 질문 본문으로 찾는다. 검색어는 서버가 100자까지만 받으므로 앞부분만 넘긴다. 삭제된 질문은 행 자체가 눌리지 않는다.
      router.push(`/hospital-chatbot/qnas?q=${encodeURIComponent(row.question.slice(0, QNA_SEARCH_MAX_LENGTH))}`);
    },
    [router],
  );

  const openHospital = React.useCallback(
    (row: ChatbotStatisticsHospitalRow) => {
      const query = chatbotStatisticsQuery(range);
      const params = new URLSearchParams({
        tab: "all",
        hospital_id: String(row.hospitalId),
        from: query.from,
        to: query.to,
      });
      router.push(`/hospital-chatbot/consultations?${params.toString()}`);
    },
    [range, router],
  );

  return (
    <div className="@container/chatbot-statistics min-w-0 space-y-4">
      <ListBoard>
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-gray-800">상담 및 이용 현황</h2>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              variant="brand"
              value={selectedPreset}
              className="w-[168px]"
              items={[
                { value: "today", label: "오늘" },
                { value: "recent7", label: "7일" },
                { value: "recent30", label: "30일" },
              ]}
              onValueChange={(value) => applyPreset(value as StandardDatePresetKey)}
            />
            <div className="w-[240px] max-w-full">
              <DateRangeFilterDropdown
                label="기간"
                hideLabel
                containerRef={datePickerRef}
                value={formatDateRange(range)}
                placeholder="기간 선택"
                selected={draftRange}
                isOpen={datePickerOpen}
                presetOptions={STANDARD_DATE_PRESET_OPTIONS}
                onToggleOpen={() => {
                  setDatePickerOpen((open) => !open);
                  setDraftRange(range);
                }}
                onSelect={(next) => {
                  setDraftRange(next);
                  if (next?.from && next.to) {
                    const settled = settleRange(next);
                    setRange(settled.range);
                    setRangeNotice(settled.notice);
                  }
                }}
                onPresetSelect={(preset) => applyPreset(preset as StandardDatePresetKey)}
                onReset={() => applyPreset("recent30")}
                onConfirm={() => {
                  setDatePickerOpen(false);
                  setDraftRange(range);
                }}
                confirmLabel="닫기"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 p-0"
              disabled={loading || refreshing}
              onClick={refresh}
              aria-label="챗봇 통계 새로고침"
              title="새로고침"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            </Button>
          </div>
        </div>

        {rangeNotice ? (
          <div role="alert" className="px-5 py-3 text-xs leading-5 text-error-500">
            {rangeNotice}
          </div>
        ) : null}

        {!loading && !overview ? (
          <div className="space-y-4 py-5">
            <LoadErrorState title="통계를 불러오지 못했습니다" message={error} />
            <div className="flex justify-center">
              <Button type="button" variant="brand" size="filter" onClick={refresh}>
                다시 시도
              </Button>
            </div>
          </div>
        ) : (
          <HospitalChatbotStatisticsSummary overview={overview} loading={loading} liveStale={liveStale} />
        )}
        {overview && error ? (
          <p role="alert" className="px-5 py-3 text-xs text-error-500">
            {error} 이전 조회 결과를 표시합니다.
          </p>
        ) : null}
      </ListBoard>
      {overview || loading ? (
        <>
          <div className="grid min-w-0 gap-4 @min-[1100px]/chatbot-statistics:grid-cols-2">
            <HospitalChatbotDailyChart items={overview?.daily ?? []} loading={loading} />
            <HospitalChatbotHeatmap cells={overview?.heatmap ?? []} loading={loading} />
          </div>

          <div className="grid min-w-0 gap-4 @min-[1100px]/chatbot-statistics:grid-cols-2">
            <HospitalChatbotTopQnas
              title="상담을 많이 유발한 질문 Top 10"
              rows={overview?.topContextQnas ?? []}
              primary="requested"
              usageCollected={usageCollected}
              loading={loading}
              onRowClick={canViewQna ? openQna : undefined}
              footer={
                overview && overview.requestedWithoutContext > 0
                  ? `질문을 보지 않고 바로 요청한 상담 ${formatChatbotNumber(overview.requestedWithoutContext)}건은 목록에 포함되지 않습니다.`
                  : undefined
              }
            />
            <HospitalChatbotTopQnas
              title="인기 질문 Top 10"
              rows={overview?.topViewedQnas ?? []}
              primary="viewed"
              usageCollected={usageCollected}
              loading={loading}
              onRowClick={canViewQna ? openQna : undefined}
              footer={usageCollected ? undefined : "클릭 수집이 시작된 뒤부터 쌓입니다."}
            />
          </div>

          <HospitalChatbotTopHospitals
            rows={overview?.topHospitals ?? []}
            usageCollected={usageCollected}
            loading={loading}
            onRowClick={canViewConsultations ? openHospital : undefined}
          />
        </>
      ) : null}
    </div>
  );
}
