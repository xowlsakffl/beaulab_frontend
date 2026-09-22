"use client";
import React from "react";
import { isApiSuccess } from "@beaulab/types";
import type { DataTableMeta } from "@beaulab/ui-admin";
import { useListData } from "@/hooks/common/useListData";
import { api } from "@/lib/common/api";
import type { HospitalEventApiItem } from "@/lib/hospital-event/list";
import { isSelectableEventAdHospitalEvent, normalizeEventAdHospitalEventOption } from "@/lib/hospital-event-ad/form";

type Query = { hospitalId: number | null; page: number };
async function fetchOptions(query: Query, signal: AbortSignal) {
  const response = await api.get<HospitalEventApiItem[]>(
    "/hospital-events",
    {
      hospital_id: query.hospitalId,
      page: query.page,
      per_page: 10,
      allow_status: "APPROVED",
      admin_status: "NORMAL",
      sort: "id",
      direction: "desc",
    },
    { signal },
  );
  if (!isApiSuccess(response)) throw new Error(response.error.message || "이벤트 목록을 불러오지 못했습니다.");
  return {
    rows: response.data.filter(isSelectableEventAdHospitalEvent).map(normalizeEventAdHospitalEventOption),
    meta: { key: JSON.stringify(query), pagination: (response.meta as DataTableMeta | null) ?? null },
  };
}

export function useEventAdEventOptions(hospitalId: number | null, enabled = true) {
  const [pagination, setPagination] = React.useState({ hospitalId, page: 1 });
  React.useEffect(() => {
    setPagination({ hospitalId, page: 1 });
  }, [hospitalId]);
  const page = pagination.hospitalId === hospitalId ? pagination.page : 1;
  const query = React.useMemo(() => ({ hospitalId, page }), [hospitalId, page]);
  const active = enabled && hospitalId !== null;
  const state = useListData({
    cacheNamespace: "hospital-events:ad-options",
    query,
    fetchRows: fetchOptions,
    enabled: active,
    errorMessage: "이벤트 목록을 불러오지 못했습니다.",
  });
  const matches = state.meta?.key === JSON.stringify(query);
  return {
    options: active && matches ? state.rows : [],
    meta: active && matches ? (state.meta?.pagination ?? null) : null,
    page,
    setPage: (nextPage: number) => setPagination({ hospitalId, page: nextPage }),
    isLoading: active && (state.loading || state.refreshing || (!matches && !state.error)),
    error: active ? state.error : null,
  };
}
