"use client";

import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import {
  InputField,
  SlidersHorizontal,
  RefreshCw,
  Search,
  CategoryBadgeList,
  FormCheckbox,
  MessagesSquare,
} from "@beaulab/ui-admin";

import { HospitalChatbotConsultationFilters } from "@/components/hospital-chatbot/consultations/HospitalChatbotConsultationFilters";
import { HospitalChatbotConsultationList } from "@/components/hospital-chatbot/consultations/HospitalChatbotConsultationList";
import { HospitalChatbotConversationPanel } from "@/components/hospital-chatbot/consultations/HospitalChatbotConversationPanel";
import { useHospitalChatbotFeed } from "@/hooks/hospital-chatbot/useHospitalChatbotFeed";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import {
  MANAGE_TABS,
  buildManageQuery,
  buildManageQueryString,
  defaultManageFilters,
  manageFiltersToRange,
  parseManageState,
  rangeToManageFilters,
  type HospitalChatbotManageFilters,
  type HospitalChatbotManageState,
  type HospitalChatbotManageTabKey,
} from "@/lib/hospital-chatbot/consultation-manage";
import { type HospitalChatbotConsultationRow } from "@/lib/hospital-chatbot/consultations";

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

  // 첫 진입의 URL만 읽는다. 이후 되돌아오기는 useSyncCurrentPageQuery가 알려 준다.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = React.useMemo(() => parseManageState(new URLSearchParams(searchParams.toString())), []);

  const [tab, setTab] = React.useState<HospitalChatbotManageTabKey>(initial.tab);
  // 입력 중인 값과 적용된 값을 나눈다. 글자를 칠 때마다 조회하면 목록이 계속 흔들린다.
  const [draft, setDraft] = React.useState<HospitalChatbotManageFilters>(initial.filters);
  const [draftRange, setDraftRange] = React.useState<DateRange | undefined>(manageFiltersToRange(initial.filters));
  const [applied, setApplied] = React.useState<HospitalChatbotManageFilters>(initial.filters);
  const [page, setPage] = React.useState(initial.page);
  const [selectedId, setSelectedId] = React.useState<number | null>(initial.selectedId);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [search, setSearch] = React.useState(initial.filters.q ?? "");
  const filterButtonRef = React.useRef<HTMLButtonElement>(null);

  const state = React.useMemo<HospitalChatbotManageState>(
    () => ({ tab, filters: applied, page, selectedId }),
    [applied, page, selectedId, tab],
  );
  const query = React.useMemo(() => buildManageQuery(state), [state]);
  const queryString = React.useMemo(() => buildManageQueryString(state), [state]);

  const { rows, meta, error, loading, refreshing, refresh, loadMore, changed, onScroll } =
    useHospitalChatbotFeed(query);
  const listRef = React.useRef<HTMLDivElement>(null);
  const refreshFromTop = React.useCallback(() => {
    listRef.current?.scrollTo({ top: 0 });
    refresh();
  }, [refresh]);

  // 뒤로가기로 돌아오면 그때의 URL을 다시 읽어 화면을 맞춘다.
  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseManageState(params);
      setSearch(next.filters.q ?? "");
      setTab(next.tab);
      setDraft(next.filters);
      setDraftRange(manageFiltersToRange(next.filters));
      setApplied(next.filters);
      setPage(next.page);
      setSelectedId(next.selectedId);
    },
  });

  const changeTab = React.useCallback(
    (key: HospitalChatbotManageTabKey) => {
      const next = { ...applied, closeReason: "" };
      setTab(key);
      setDraft(next);
      setDraftRange(manageFiltersToRange(next));
      setApplied(next);
      setPage(1);
    },
    [applied],
  );

  const changeRange = React.useCallback((range: DateRange | undefined) => {
    setDraftRange(range);
    setDraft((current) => rangeToManageFilters(range, current));
  }, []);

  const apply = React.useCallback(() => {
    setPage(1);
    setApplied(draft);
    setFiltersOpen(false);
  }, [draft]);

  const reset = React.useCallback(() => {
    const next = { ...defaultManageFilters(), q: applied.q, mine: applied.mine };
    setDraft(next);
    setDraftRange(manageFiltersToRange(next));
    setApplied(next);
    setPage(1);
  }, [applied.q, applied.mine]);

  const select = React.useCallback((row: HospitalChatbotConsultationRow) => setSelectedId(row.id), []);

  React.useEffect(() => {
    const q = search.trim();
    if (q === (applied.q ?? "")) return;
    const timer = window.setTimeout(() => {
      setApplied((current) => ({ ...current, q }));
      setDraft((current) => ({ ...current, q }));
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, applied.q]);

  return (
    <div className="flex h-full min-h-[560px] flex-col gap-4 lg:flex-row">
      <aside className="flex w-full flex-none flex-col rounded-xl border border-gray-200 bg-white lg:w-[400px]">
        <div className="relative flex flex-none items-center justify-between border-b border-gray-200 px-4 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-4" role="group" aria-label="상담 목록 및 담당 필터">
            <h2 className="text-base font-semibold text-gray-900">상담 목록</h2>
            <div
              className="flex h-10 shrink-0 items-center [&_input]:m-0 [&_input]:block [&_input]:size-4 [&_input]:rounded [&_input]:focus-visible:outline-2 [&_input]:focus-visible:outline-offset-2 [&_input]:focus-visible:outline-brand-500 [&_svg]:size-3 [&>label]:h-10 [&>label]:items-center [&>label]:gap-1.5 [&>label]:space-x-0 [&>label>div]:flex [&>label>div]:size-4 [&>label>div]:shrink-0 [&>label>div]:items-center [&>label>div]:justify-center"
              title="담당자 없는 대기 상담도 함께 표시합니다"
            >
              <FormCheckbox
                label="내 담당"
                checked={Boolean(applied.mine)}
                labelClassName={`whitespace-nowrap text-xs leading-4 font-medium transition-colors ${applied.mine ? "text-brand-600" : "text-gray-600 group-hover:text-gray-900"}`}
                onChange={(mine) => {
                  setApplied((current) => ({ ...current, mine }));
                  setDraft((current) => ({ ...current, mine }));
                  setPage(1);
                }}
              />
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              ref={filterButtonRef}
              type="button"
              title="조건"
              aria-label="조건"
              aria-expanded={filtersOpen}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              onClick={() => setFiltersOpen((open) => !open)}
            >
              <SlidersHorizontal className="h-5 w-5" />
            </button>
            <button
              type="button"
              title="새로고침"
              aria-label="새로고침"
              disabled={refreshing}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              onClick={refreshFromTop}
            >
              <RefreshCw className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
          {filtersOpen ? (
            <HospitalChatbotConsultationFilters
              range={draftRange}
              anchorRef={filterButtonRef}
              onClose={() => setFiltersOpen(false)}
              onRangeChange={changeRange}
              onApply={apply}
              onReset={reset}
            />
          ) : null}
        </div>
        <div className="flex flex-none flex-wrap items-center gap-1.5 px-4 pt-3 pb-1">
          {MANAGE_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={item.key === tab}
              className="rounded-full outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-brand-300"
              onClick={() => changeTab(item.key)}
            >
              <CategoryBadgeList
                values={[`${item.label} ${error ? "-" : (meta?.status_counts?.[item.key] ?? "-")}`]}
                primaryValues={
                  item.key === tab ? [`${item.label} ${error ? "-" : (meta?.status_counts?.[item.key] ?? "-")}`] : []
                }
              />
            </button>
          ))}
        </div>
        <div
          className="flex flex-none items-center gap-3 border-b border-gray-200 px-4 py-3"
          role="group"
          aria-label="병의원 검색"
        >
          <div className="relative min-w-0 flex-1">
            <InputField
              className="h-10 pl-9 text-sm"
              aria-label="병의원 ID, 병의원명 검색"
              placeholder="병의원 ID, 병의원명 검색"
              value={search}
              maxLength={191}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400"
            />
          </div>
        </div>

        <HospitalChatbotConsultationList
          rows={rows}
          hasMore={Boolean(meta?.next_cursor)}
          changed={changed}
          listRef={listRef}
          onScroll={onScroll}
          onRefresh={refreshFromTop}
          loading={loading}
          refreshing={refreshing}
          error={error}
          selectedId={selectedId}
          onSelect={select}
          onLoadMore={loadMore}
        />
      </aside>

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
        {selectedId !== null ? (
          // 상담을 바꾸면 패널을 새로 올린다. 앞 상담의 메시지·순번이 남지 않는다.
          <HospitalChatbotConversationPanel key={selectedId} consultationId={selectedId} onChanged={refresh} />
        ) : (
          <div className="m-auto flex min-h-64 max-w-sm flex-col items-center px-6 py-12 text-center">
            <div className="mb-5 flex size-16 items-center justify-center rounded-lg bg-brand-50">
              <MessagesSquare aria-hidden="true" className="size-8 text-brand-400" strokeWidth={1.5} />
            </div>
            <p className="text-base font-semibold text-gray-800">병의원 상담</p>
            <p className="mt-2 text-sm leading-6 text-gray-400">선택된 상담이 없습니다.</p>
          </div>
        )}
      </section>
    </div>
  );
}
