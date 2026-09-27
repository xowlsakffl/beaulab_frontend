"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { isApiSuccess } from "@beaulab/types";
import { useGlobalAlert, type DataTableMeta } from "@beaulab/ui-admin";

import { HospitalChatbotConsultationRecordFilters } from "@/components/hospital-chatbot/consultations/HospitalChatbotConsultationRecordFilters";
import { HospitalChatbotConsultationRecordTable } from "@/components/hospital-chatbot/consultations/HospitalChatbotConsultationRecordTable";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { api, downloadFile } from "@/lib/common/api";
import { buildPresetDateRange, formatLocalDate } from "@/lib/common/date-range-filter";
import {
  buildRecordExportPath,
  buildRecordQuery,
  buildRecordQueryString,
  emptyRecordFilters,
  parseRecordTableState,
  recordExportFileName,
  validateRecordExport,
  type HospitalChatbotRecordFilters,
} from "@/lib/hospital-chatbot/consultation-records";
import {
  normalizeHospitalChatbotConsultation,
  type HospitalChatbotConsultationApiItem,
} from "@/lib/hospital-chatbot/consultations";

/** 기본 기간. PRD ADM-S05 권장안이 최근 7일 또는 30일이다. */
function defaultRange(): DateRange {
  return buildPresetDateRange("recent30");
}

function rangeToFilters(range: DateRange | undefined, base: HospitalChatbotRecordFilters) {
  return {
    ...base,
    from: range?.from ? formatLocalDate(range.from) : "",
    // 시작일만 고르고 닫으면 그 하루를 본다. to를 비우면 서버가 기간 없는 조회로 읽는다.
    to: range?.to ? formatLocalDate(range.to) : range?.from ? formatLocalDate(range.from) : "",
  };
}

/** Y-M-D 문자열을 달력이 쓰는 Date 범위로 되돌린다. */
function filtersToRange(filters: HospitalChatbotRecordFilters): DateRange | undefined {
  if (filters.from === "") return undefined;
  const from = new Date(`${filters.from}T00:00:00`);
  const to = filters.to === "" ? from : new Date(`${filters.to}T00:00:00`);
  return Number.isNaN(from.getTime()) ? undefined : { from, to };
}

export default function HospitalChatbotConsultationRecordsPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { showAlert } = useGlobalAlert();

  // 조건은 URL이 정본이다. 상세로 나갔다 돌아와도 살아 있어야 한다(PRD ADM-S05).
  const initial = React.useMemo(() => {
    const fallback = rangeToFilters(defaultRange(), emptyRecordFilters("", ""));
    return parseRecordTableState(new URLSearchParams(searchParams.toString()), fallback);
    // 첫 진입의 URL만 읽는다. 이후 되돌아오기는 useSyncCurrentPageQuery가 알려 준다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 입력 중인 값과 적용된 값을 나눈다. 글자를 칠 때마다 조회하면 목록이 계속 흔들린다.
  const [draft, setDraft] = React.useState<HospitalChatbotRecordFilters>(initial.filters);
  const [draftRange, setDraftRange] = React.useState<DateRange | undefined>(filtersToRange(initial.filters));
  const [applied, setApplied] = React.useState<HospitalChatbotRecordFilters>(initial.filters);
  const [page, setPage] = React.useState(initial.page);
  const [exporting, setExporting] = React.useState(false);

  const query = React.useMemo(() => buildRecordQuery(applied, page), [applied, page]);
  const queryString = React.useMemo(() => buildRecordQueryString(applied, page), [applied, page]);

  // 폼을 고쳐 놓고 검색을 누르지 않은 상태. 이때 내보내면 화면과 다른 파일을 받는다.
  const dirty = React.useMemo(() => queryString !== buildRecordQueryString(draft, page), [draft, page, queryString]);

  const fetchRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<HospitalChatbotConsultationApiItem[]>(
      "/hospital-chatbot/consultations",
      nextQuery,
      { signal, latestKey: "hospital-chatbot:consultation-records:list" },
    );

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "상담 기록 조회에 실패했습니다.");
    }

    const meta = response.meta as DataTableMeta | null;
    return {
      rows: response.data.map(normalizeHospitalChatbotConsultation),
      meta: meta
        ? {
            current_page: meta.current_page,
            per_page: meta.per_page,
            total: meta.total,
            last_page: meta.last_page,
          }
        : null,
    };
  }, []);

  const { rows, meta, error, loading, refreshing } = useListData({
    cacheNamespace: "hospital-chatbot-consultation-records",
    query,
    fetchRows,
    errorMessage: "상담 기록 조회 중 오류가 발생했습니다.",
  });

  const changeDraft = React.useCallback((next: Partial<HospitalChatbotRecordFilters>) => {
    setDraft((current) => ({ ...current, ...next }));
  }, []);

  const changeRange = React.useCallback((range: DateRange | undefined) => {
    setDraftRange(range);
    setDraft((current) => rangeToFilters(range, current));
  }, []);

  const apply = React.useCallback(() => {
    setPage(1);
    setApplied(draft);
  }, [draft]);

  const reset = React.useCallback(() => {
    const range = defaultRange();
    const next = rangeToFilters(range, emptyRecordFilters("", ""));
    setDraftRange(range);
    setDraft(next);
    setApplied(next);
    setPage(1);
  }, []);

  // 뒤로가기로 돌아오면 그때의 URL을 다시 읽어 화면을 맞춘다.
  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const fallback = rangeToFilters(defaultRange(), emptyRecordFilters("", ""));
      const next = parseRecordTableState(params, fallback);
      setDraft(next.filters);
      setDraftRange(filtersToRange(next.filters));
      setApplied(next.filters);
      setPage(next.page);
    },
  });

  /**
   * 내보내기는 적용된 조건을 쓴다.
   *
   * 입력 중인 값으로 내보내면 화면의 목록과 받은 파일이 달라진다. 무엇을 받은
   * 것인지 알 수 없어지는 쪽이 "검색을 한 번 더 눌러야 한다"보다 나쁘다.
   */
  const exportCsv = React.useCallback(async () => {
    const invalid = validateRecordExport(applied);
    if (invalid !== null) {
      showAlert({ variant: "error", title: "내보내기 실패", message: invalid });
      return;
    }

    setExporting(true);

    try {
      await downloadFile(buildRecordExportPath(applied), recordExportFileName(applied));
    } catch (downloadError) {
      // 기간·건수 상한은 서버 설정값이다. 몇 건인지까지 서버가 알려 주므로 그대로 보여 준다.
      showAlert({
        variant: "error",
        title: "내보내기 실패",
        message: downloadError instanceof Error ? downloadError.message : "상담 기록을 내보내지 못했습니다.",
      });
    } finally {
      setExporting(false);
    }
  }, [applied, showAlert]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
        지난 상담을 조건별로 찾아보고 CSV로 내려받을 수 있습니다. 행을 누르면 그 상담의 대화와 상태 이력을 볼 수
        있습니다. 진행 중인 상담은 <strong className="font-semibold text-gray-800">상담 연결</strong> 화면에서
        다룹니다.
      </div>

      <HospitalChatbotConsultationRecordFilters
        draft={draft}
        range={draftRange}
        exporting={exporting}
        dirty={dirty}
        onChange={changeDraft}
        onRangeChange={changeRange}
        onApply={apply}
        onReset={reset}
        onExport={() => void exportCsv()}
      />

      <HospitalChatbotConsultationRecordTable
        rows={rows}
        meta={meta}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onGoPage={setPage}
        onRowClick={(row) => router.push(`/hospital-chatbot/consultations/${row.id}`)}
      />
    </div>
  );
}
