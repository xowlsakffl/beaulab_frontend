"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { Button, DateRangeFilterDropdown } from "@beaulab/ui-admin";

import { LoadErrorState } from "@/components/common/LoadErrorState";
import { HospitalChatbotDailyChart } from "@/components/hospital-chatbot/dashboard/HospitalChatbotDailyChart";
import { HospitalChatbotDashboardSummary } from "@/components/hospital-chatbot/dashboard/HospitalChatbotDashboardSummary";
import { HospitalChatbotHeatmap } from "@/components/hospital-chatbot/dashboard/HospitalChatbotHeatmap";
import { HospitalChatbotTopHospitals } from "@/components/hospital-chatbot/dashboard/HospitalChatbotTopHospitals";
import { HospitalChatbotTopQnas } from "@/components/hospital-chatbot/dashboard/HospitalChatbotTopQnas";
import { useHospitalChatbotDashboard } from "@/hooks/hospital-chatbot/useHospitalChatbotDashboard";
import { useHospitalChatbotPermissions } from "@/hooks/hospital-chatbot/useHospitalChatbotPermissions";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import {
  STANDARD_DATE_PRESET_OPTIONS,
  buildPresetDateRange,
  formatDateRange,
  type StandardDatePresetKey,
} from "@/lib/common/date-range-filter";
import {
  CHATBOT_DASHBOARD_MAX_DAYS,
  buildChatbotDashboardQueryString,
  chatbotDashboardQuery,
  chatbotDashboardRangeProblem,
  defaultChatbotDashboardRange,
  formatChatbotNumber,
  parseChatbotDashboardRange,
  usageCollectedForPeriod,
  type ChatbotDashboardHospitalRow,
  type ChatbotDashboardQnaRow,
} from "@/lib/hospital-chatbot/dashboard";

/** Q&A 관리 목록 검색어(`q`)의 서버 상한. HospitalChatBotQnaListForStaffRequest와 같다. */
const QNA_SEARCH_MAX_LENGTH = 100;

/**
 * 서버가 422로 막을 기간(뒤집힘·366일 초과)은 기본 30일로 되돌리고 그 사실을 알린다(§14).
 * 멀쩡한 기간은 그대로 두고 안내를 지운다.
 */
function settleRange(range: DateRange): { range: DateRange; notice: string | null } {
  const problem = chatbotDashboardRangeProblem(range);
  if (!problem) return { range, notice: null };
  return {
    range: defaultChatbotDashboardRange(),
    notice:
      problem === "too_long"
        ? `조회 기간은 최대 ${CHATBOT_DASHBOARD_MAX_DAYS}일입니다. 기본 30일로 되돌렸습니다.`
        : "시작일이 종료일보다 늦어 기본 30일로 되돌렸습니다.",
  };
}

/**
 * 병의원 챗봇 대시보드(대시보드 PRD ADM-D01).
 *
 * 기간 하나로 서버가 화면 전체를 준다. 기간은 URL이 정본이라 새로고침·뒤로가기·링크 공유가 그대로 된다.
 * 표의 행은 상세를 여기서 펼치지 않고 Q&A 관리·상담 관리로 보낸다. 상세는 그 화면들의 일이다.
 */
export default function HospitalChatbotDashboardPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { canViewQna } = useHospitalChatbotPermissions();

  // 첫 진입의 URL만 읽는다. 이후 되돌아오기는 useSyncCurrentPageQuery가 알려 준다.
  const initial = React.useMemo(
    () => settleRange(parseChatbotDashboardRange(new URLSearchParams(searchParams.toString()))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [range, setRange] = React.useState<DateRange>(initial.range);
  const [draftRange, setDraftRange] = React.useState<DateRange | undefined>(initial.range);
  const [rangeNotice, setRangeNotice] = React.useState<string | null>(initial.notice);
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);
  const datePickerRef = React.useRef<HTMLDivElement | null>(null);

  const queryString = React.useMemo(() => buildChatbotDashboardQueryString(range), [range]);
  const { overview, loading, refreshing, error, liveStale, refresh } = useHospitalChatbotDashboard(range);

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = settleRange(parseChatbotDashboardRange(params));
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

  const usageCollected = overview ? usageCollectedForPeriod(overview.funnel.collectedSince, overview.period.to) : false;

  const openQna = React.useCallback(
    (row: ChatbotDashboardQnaRow) => {
      // Q&A 관리는 질문 본문으로 찾는다. 검색어는 서버가 100자까지만 받으므로 앞부분만 넘긴다. 삭제된 질문은 행 자체가 눌리지 않는다.
      router.push(`/hospital-chatbot/qnas?q=${encodeURIComponent(row.question.slice(0, QNA_SEARCH_MAX_LENGTH))}`);
    },
    [router],
  );

  const openHospital = React.useCallback(
    (row: ChatbotDashboardHospitalRow) => {
      const query = chatbotDashboardQuery(range);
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
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          상담 지표는 상담 기록에서, 열람·클릭은 병의원 화면에서 보내는 이용 이벤트에서 셉니다. 기간은{" "}
          <strong className="font-semibold text-gray-800">요청 시각</strong> 기준입니다.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-[260px]">
            <DateRangeFilterDropdown
              label="기간"
              hideLabel
              containerRef={datePickerRef}
              value={formatDateRange(draftRange)}
              placeholder="기간 선택"
              selected={draftRange}
              isOpen={datePickerOpen}
              presetOptions={STANDARD_DATE_PRESET_OPTIONS}
              onToggleOpen={() => setDatePickerOpen((open) => !open)}
              onSelect={setDraftRange}
              onPresetSelect={(preset) => applyPreset(preset as StandardDatePresetKey)}
              onReset={() => applyPreset("recent30")}
              onConfirm={() => applyRange(draftRange)}
            />
          </div>
          <Button type="button" variant="outline" size="sm" disabled={refreshing} onClick={refresh}>
            {refreshing ? "불러오는 중..." : "새로고침"}
          </Button>
        </div>
      </div>

      {rangeNotice ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {rangeNotice}
        </div>
      ) : null}

      {!loading && (error || !overview) ? (
        <div className="space-y-4">
          <LoadErrorState title="대시보드를 불러오지 못했습니다" message={error} />
          <div className="flex justify-center">
            <Button type="button" variant="brand" onClick={refresh}>
              다시 시도
            </Button>
          </div>
        </div>
      ) : (
        <>
          <HospitalChatbotDashboardSummary overview={overview} loading={loading} liveStale={liveStale} />

          <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <HospitalChatbotDailyChart items={overview?.daily ?? []} loading={loading} />
            <HospitalChatbotHeatmap cells={overview?.heatmap ?? []} loading={loading} />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <HospitalChatbotTopQnas
              title="상담을 많이 유발한 질문 Top 10"
              description="이 질문을 보다가 상담원 연결을 눌렀습니다. 위에 있을수록 답변 보완이 급합니다. 전환율은 클릭 대비 상담입니다."
              rows={overview?.topContextQnas ?? []}
              primary="requested"
              usageCollected={usageCollected}
              loading={loading}
              onRowClick={canViewQna ? openQna : undefined}
              footer={
                overview && overview.requestedWithoutContext > 0
                  ? `질문을 보지 않고 바로 요청한 상담 ${formatChatbotNumber(overview.requestedWithoutContext)}건은 표에 없습니다.`
                  : undefined
              }
            />
            <HospitalChatbotTopQnas
              title="인기 질문 Top 10"
              description="많이 본 질문입니다. 많이 보는데 상담으로 안 가면 잘 된 답변입니다."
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
            onRowClick={openHospital}
          />
        </>
      )}
    </div>
  );
}
