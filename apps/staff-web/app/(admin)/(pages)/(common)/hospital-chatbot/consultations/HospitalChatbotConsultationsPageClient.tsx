"use client";

import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { isApiSuccess } from "@beaulab/types";
import { Button, useGlobalAlert, type DataTableMeta } from "@beaulab/ui-admin";

import { HospitalChatbotConsultationFilters } from "@/components/hospital-chatbot/consultations/HospitalChatbotConsultationFilters";
import { HospitalChatbotConsultationList } from "@/components/hospital-chatbot/consultations/HospitalChatbotConsultationList";
import { HospitalChatbotConversationPanel } from "@/components/hospital-chatbot/consultations/HospitalChatbotConversationPanel";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { api, downloadFile } from "@/lib/common/api";
import { realtime } from "@/lib/common/realtime";
import {
  MANAGE_TABS,
  buildManageQuery,
  buildManageQueryString,
  defaultManageFilters,
  manageFiltersToRange,
  manageTabForStatus,
  parseManageState,
  rangeToManageFilters,
  toRecordFilters,
  type HospitalChatbotManageFilters,
  type HospitalChatbotManageState,
  type HospitalChatbotManageTabKey,
} from "@/lib/hospital-chatbot/consultation-manage";
import {
  buildRecordExportPath,
  recordExportFileName,
  validateRecordExport,
} from "@/lib/hospital-chatbot/consultation-records";
import {
  normalizeHospitalChatbotConsultation,
  type HospitalChatbotConsultationApiItem,
  type HospitalChatbotConsultationRow,
} from "@/lib/hospital-chatbot/consultations";

/** 실시간이 끊겨 있어도 목록이 멈추지 않게 받쳐 주는 주기. */
const POLL_INTERVAL_MS = 10_000;

function sameFilters(a: HospitalChatbotManageFilters, b: HospitalChatbotManageFilters): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * 상담 관리. 왼쪽에 상담 목록, 오른쪽에 고른 상담의 대화.
 *
 * 예전의 "상담 연결"(대기 목록)과 "상담 기록"(지난 상담 조회·CSV)을 한 화면으로 합쳤다.
 * 탭이 어느 상담을 보는지 정하고, 조건 폼은 그 안에서 더 좁힌다. 탭·조건·페이지·열어 둔
 * 상담이 전부 URL에 있어서 새로고침·뒤로가기·링크 공유가 그대로 된다.
 */
export default function HospitalChatbotConsultationsPageClient() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { showAlert } = useGlobalAlert();

  // 첫 진입의 URL만 읽는다. 이후 되돌아오기는 useSyncCurrentPageQuery가 알려 준다.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = React.useMemo(() => parseManageState(new URLSearchParams(searchParams.toString())), []);
  /*
   * 링크로 들어온 상담은 어느 탭에 있는지 읽어 봐야 안다. 탭을 명시하지 않은 첫 선택 한 번만
   * 그 상담이 보이는 탭으로 옮긴다. 그 뒤로는 옮기지 않는다. 진행 중 상담을 끝냈다고
   * 종료 탭으로 튀어 버리면 안 된다.
   */
  const followsSelectedTabRef = React.useRef(initial.selectedId !== null && !searchParams.has("tab"));

  const [tab, setTab] = React.useState<HospitalChatbotManageTabKey>(initial.tab);
  // 입력 중인 값과 적용된 값을 나눈다. 글자를 칠 때마다 조회하면 목록이 계속 흔들린다.
  const [draft, setDraft] = React.useState<HospitalChatbotManageFilters>(initial.filters);
  const [draftRange, setDraftRange] = React.useState<DateRange | undefined>(manageFiltersToRange(initial.filters));
  const [applied, setApplied] = React.useState<HospitalChatbotManageFilters>(initial.filters);
  const [page, setPage] = React.useState(initial.page);
  const [selectedId, setSelectedId] = React.useState<number | null>(initial.selectedId);
  // 조건을 걸어 둔 채 들어왔으면 폼을 펼쳐 둔다. 무엇이 걸려 있는지 보여야 한다.
  const [filtersOpen, setFiltersOpen] = React.useState(
    () => !sameFilters(initial.filters, defaultManageFilters(initial.tab)),
  );
  const [exporting, setExporting] = React.useState(false);

  const state = React.useMemo<HospitalChatbotManageState>(
    () => ({ tab, filters: applied, page, selectedId }),
    [applied, page, selectedId, tab],
  );
  const query = React.useMemo(() => buildManageQuery(state), [state]);
  const queryString = React.useMemo(() => buildManageQueryString(state), [state]);

  // 폼을 고쳐 놓고 검색을 누르지 않은 상태. 이때 내보내면 화면과 다른 파일을 받는다.
  const dirty = React.useMemo(() => !sameFilters(draft, applied), [applied, draft]);
  const filtersActive = React.useMemo(() => !sameFilters(applied, defaultManageFilters(tab)), [applied, tab]);

  const fetchRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<HospitalChatbotConsultationApiItem[]>("/hospital-chatbot/consultations", nextQuery, {
      signal,
      latestKey: "hospital-chatbot:consultations:list",
    });

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "상담 목록 조회에 실패했습니다.");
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

  const { rows, meta, error, loading, refreshing, fetchList } = useListData({
    cacheNamespace: "hospital-chatbot-consultations",
    query,
    fetchRows,
    errorMessage: "상담 목록 조회 중 오류가 발생했습니다.",
  });

  const refresh = React.useCallback(() => {
    void fetchList(true);
  }, [fetchList]);

  // 대기 목록 실시간 구독. 새 요청과 상태 변화가 오면 목록을 다시 읽는다.
  // 행 단위로 끼워 넣지 않는 이유는 필터·정렬·페이지가 서버 쪽 규칙이기 때문이다.
  React.useEffect(() => {
    const echo = realtime();
    if (!echo) return;

    const name = "hospital-chatbot.queue";
    echo.private(name).listen(".hospital-chatbot.queue.changed", refresh);

    return () => {
      echo.leave(name);
    };
  }, [refresh]);

  // 실시간이 끊겨 있어도 목록이 멈추지 않게 받쳐 준다. 끝난 상담만 보는 탭은 바뀔 게 없다.
  const pollsList = tab !== "closed";
  React.useEffect(() => {
    if (!pollsList) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [pollsList, refresh]);

  // 뒤로가기로 돌아오면 그때의 URL을 다시 읽어 화면을 맞춘다.
  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseManageState(params);
      setTab(next.tab);
      setDraft(next.filters);
      setDraftRange(manageFiltersToRange(next.filters));
      setApplied(next.filters);
      setPage(next.page);
      setSelectedId(next.selectedId);
    },
  });

  const changeTab = React.useCallback((key: HospitalChatbotManageTabKey) => {
    const next = defaultManageFilters(key);
    setTab(key);
    setDraft(next);
    setDraftRange(manageFiltersToRange(next));
    setApplied(next);
    setPage(1);
  }, []);

  const changeDraft = React.useCallback((next: Partial<HospitalChatbotManageFilters>) => {
    setDraft((current) => ({ ...current, ...next }));
  }, []);

  const changeRange = React.useCallback((range: DateRange | undefined) => {
    setDraftRange(range);
    setDraft((current) => rangeToManageFilters(range, current));
  }, []);

  const apply = React.useCallback(() => {
    setPage(1);
    setApplied(draft);
  }, [draft]);

  const reset = React.useCallback(() => {
    const next = defaultManageFilters(tab);
    setDraft(next);
    setDraftRange(manageFiltersToRange(next));
    setApplied(next);
    setPage(1);
  }, [tab]);

  /**
   * 내보내기는 적용된 조건을 쓴다.
   *
   * 입력 중인 값으로 내보내면 화면의 목록과 받은 파일이 달라진다. 무엇을 받은
   * 것인지 알 수 없어지는 쪽이 "검색을 한 번 더 눌러야 한다"보다 나쁘다.
   */
  const exportCsv = React.useCallback(async () => {
    const filters = toRecordFilters({ tab, filters: applied });
    const invalid = validateRecordExport(filters);
    if (invalid !== null) {
      showAlert({ variant: "error", title: "내보내기 실패", message: invalid });
      return;
    }

    setExporting(true);

    try {
      await downloadFile(buildRecordExportPath(filters), recordExportFileName(filters));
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
  }, [applied, showAlert, tab]);

  const select = React.useCallback((row: HospitalChatbotConsultationRow) => setSelectedId(row.id), []);

  const followSelected = React.useCallback(
    (row: HospitalChatbotConsultationRow) => {
      if (!followsSelectedTabRef.current) return;
      followsSelectedTabRef.current = false;

      const target = manageTabForStatus(row.status);
      if (target !== tab) changeTab(target);
    },
    [changeTab, tab],
  );

  const waitingCount = React.useMemo(() => rows.filter((row) => row.status === "WAITING").length, [rows]);

  // rows는 한 페이지 분량이다. 뒤에 더 있으면 "이 페이지" 기준임을 밝힌다.
  const waitingLabel = React.useMemo(() => {
    if (waitingCount === 0) return null;
    const hasMorePages = (meta?.last_page ?? 1) > 1;
    return hasMorePages ? `이 페이지 대기 ${waitingCount}건` : `대기 ${waitingCount}건`;
  }, [meta, waitingCount]);

  return (
    <div className="flex h-full min-h-[560px] gap-4">
      <aside className="flex w-[400px] flex-none flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-none items-center justify-between gap-2 border-b border-gray-200 px-3 py-2.5">
          <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
            {MANAGE_TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={item.key === tab}
                className={`rounded-md px-2.5 py-1 text-sm font-medium transition ${
                  item.key === tab ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
                onClick={() => changeTab(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={filtersOpen}
              className={filtersActive ? "border-brand-400 text-brand-700" : undefined}
              onClick={() => setFiltersOpen((open) => !open)}
            >
              {filtersActive ? "조건 ●" : "조건"}
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={refreshing} onClick={refresh}>
              {refreshing ? "..." : "새로고침"}
            </Button>
          </div>
        </div>

        {filtersOpen ? (
          <HospitalChatbotConsultationFilters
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
        ) : null}

        {waitingLabel ? (
          <div className="flex-none border-b border-amber-100 bg-amber-50/70 px-4 py-1.5 text-theme-xs font-semibold text-amber-700">
            {waitingLabel} · 먼저 누른 상담원 한 명만 연결됩니다
          </div>
        ) : null}

        <HospitalChatbotConsultationList
          rows={rows}
          meta={meta}
          loading={loading}
          refreshing={refreshing}
          error={error}
          selectedId={selectedId}
          onSelect={select}
          onGoPage={setPage}
        />
      </aside>

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
        {selectedId !== null ? (
          // 상담을 바꾸면 패널을 새로 올린다. 앞 상담의 메시지·순번이 남지 않는다.
          <HospitalChatbotConversationPanel
            key={selectedId}
            consultationId={selectedId}
            onChanged={refresh}
            onLoaded={followSelected}
          />
        ) : (
          <div className="m-auto max-w-sm p-6 text-center">
            <p className="text-base font-semibold text-gray-700">왼쪽에서 상담을 고르세요</p>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              대기 중인 상담을 고르면 여기서 바로 연결하고 대화할 수 있습니다. 끝난 상담은 종료·취소 탭에서
              대화와 상태 이력을 다시 볼 수 있고, 조건을 걸어 CSV로 내려받을 수 있습니다.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
