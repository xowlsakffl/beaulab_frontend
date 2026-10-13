"use client";
import { useImmediateListFilters } from "@/hooks/common/useImmediateListFilters";

import { ListBoard } from "@/components/common/ListBoard";
import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { isApiSuccess } from "@beaulab/types";
import type { DataTableMeta } from "@beaulab/ui-admin";
import { VideoConsentsDataTable } from "@/components/video-consent/list/VideoConsentsDataTable";
import { VideoConsentsFilterPanel } from "@/components/video-consent/list/VideoConsentsFilterPanel";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { api } from "@/lib/common/api";
import { cycleTableSort } from "@/lib/common/sort";
import {
  DEFAULT_VIDEO_CONSENT_SORT,
  EMPTY_VIDEO_CONSENT_FILTERS,
  parseVideoConsentQuery,
  videoConsentApiQuery,
  videoConsentFilters,
  videoConsentSearch,
  type VideoConsentQuery,
  type VideoConsentRow,
  type VideoConsentSortField,
} from "@/lib/video-consent/list";

export default function VideoConsentsTableClient() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = React.useState(() => parseVideoConsentQuery(new URLSearchParams(searchParams.toString())));
  const [filters, setFilters] = React.useState(() => videoConsentFilters(query));
  useImmediateListFilters({ ...filters, q: query.q }, videoConsentFilters(query), (next) => {
    setQuery((current) => ({ ...current, ...next, page: 1 }));
  });
  const queryString = React.useMemo(() => videoConsentSearch(query), [query]);

  const fetchRows = React.useCallback(async (nextQuery: VideoConsentQuery, signal: AbortSignal) => {
    const response = await api.get<VideoConsentRow[]>("/videos/consents", videoConsentApiQuery(nextQuery), {
      signal,
      latestKey: "videos:consents:list",
    });
    if (!isApiSuccess(response)) throw new Error(response.error.message || "영상 동의여부 목록 조회에 실패했습니다.");
    return { rows: response.data, meta: (response.meta as DataTableMeta | null) ?? null };
  }, []);

  const { rows, meta, error, loading, refreshing } = useListData({
    cacheNamespace: "videos:consents",
    query,
    fetchRows,
    errorMessage: "영상 동의여부 목록 조회 중 오류가 발생했습니다.",
  });

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseVideoConsentQuery(params);
      setQuery(next);
      setFilters(videoConsentFilters(next));
    },
  });

  const onToggleSort = React.useCallback((field: VideoConsentSortField) => {
    setQuery((previous) => ({
      ...previous,
      page: 1,
      sort: cycleTableSort(previous.sort, field, DEFAULT_VIDEO_CONSENT_SORT),
    }));
  }, []);

  return (
    <div className="space-y-6">
      <ListBoard>
        <VideoConsentsFilterPanel
          filters={filters}
          onChange={setFilters}
          onSearch={() => {
            const next = { ...filters, q: filters.q.trim() };
            setFilters(next);
            setQuery((previous) => ({ ...previous, ...next, page: 1 }));
          }}
          onReset={() => {
            setFilters(videoConsentFilters(EMPTY_VIDEO_CONSENT_FILTERS));
            setQuery({
              ...videoConsentFilters(EMPTY_VIDEO_CONSENT_FILTERS),
              page: 1,
              sort: DEFAULT_VIDEO_CONSENT_SORT,
            });
          }}
        />
        <VideoConsentsDataTable
          rows={rows}
          meta={meta}
          error={error}
          loading={loading}
          refreshing={refreshing}
          sort={query.sort}
          onToggleSort={onToggleSort}
          onGoPage={(page) => setQuery((previous) => ({ ...previous, page }))}
        />
      </ListBoard>
    </div>
  );
}
