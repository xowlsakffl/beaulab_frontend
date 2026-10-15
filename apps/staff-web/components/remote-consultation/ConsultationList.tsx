"use client";
import { ListBoard } from "@/components/common/ListBoard";
import { cycleTableSort } from "@/lib/common/sort";
import { EmptyImagePlaceholder } from "@/components/common/EmptyImagePlaceholder";
import React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { isApiSuccess } from "@beaulab/types";
import {
  CategoryBadgeList,
  DataTable,
  DataTableSortHeader,
  type DataTableColumn,
  type DataTableMeta,
} from "@beaulab/ui-admin";
import { formatLocalDateTime } from "@/lib/common/date-time";
import { useUnreadNotificationRows } from "@/hooks/notification/useUnreadNotificationRows";
import { api } from "@/lib/common/api";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { ConsultationPhoto } from "./ConsultationPhoto";
import { CONSULTATION_PATH, parseFilters, filterQuery, type ConsultationRow } from "@/lib/remote-consultation/types";
import { ApprovalBadge } from "./ConsultationSections";
import { ConsultationFilters } from "./ConsultationFilters";

const SORT_FIELDS = ["id", "created_at", "answer_count", "approval_status"] as const;
type SortField = (typeof SORT_FIELDS)[number];
function parseQuery(params: Pick<URLSearchParams, "get">) {
  const rawPage = Number(params.get("page") ?? 1);
  const page = Number.isInteger(rawPage) && rawPage > 0 && rawPage <= 100000 ? rawPage : 1;
  const field = params.get("sort") as SortField;
  const sort = SORT_FIELDS.includes(field) ? field : undefined;
  const direction: "asc" | "desc" = params.get("direction") === "asc" ? "asc" : "desc";
  return { ...parseFilters(params), page, sort, direction };
}

export default function ConsultationList() {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = React.useState(() => parseQuery(params));
  const search = new URLSearchParams(filterQuery(query, query.page));
  if (query.sort) {
    search.set("sort", query.sort);
    search.set("direction", query.direction);
  }
  const serialized = search.toString();
  const filterKey = filterQuery(query);
  useSyncCurrentPageQuery({
    pathname: CONSULTATION_PATH,
    queryString: serialized,
    searchParams: params,
    onNavigate: (next) => setQuery(parseQuery(next)),
  });
  const fetchRows = React.useCallback(async (q: typeof query, signal: AbortSignal) => {
    const response = await api.get<ConsultationRow[]>("/remote-consultations", q, {
      signal,
      latestKey: "remote-consultations:list",
    });
    if (!isApiSuccess(response)) throw new Error(response.error.message);
    return { rows: response.data, meta: response.meta as DataTableMeta | null };
  }, []);
  const { rows, meta, error, loading, refreshing } = useListData({
    cacheNamespace: "remote-consultations",
    query,
    fetchRows,
    errorMessage: "비대면 상담 목록을 불러오지 못했습니다.",
    cacheTtlMs: 0,
  });
  const unreadRowClass = useUnreadNotificationRows(rows, "remote_consultation");
  const returnTo = `${CONSULTATION_PATH}${serialized ? `?${serialized}` : ""}`;
  const href = (id: number, quotes = false) =>
    `${CONSULTATION_PATH}/${id}${quotes ? "/quotes" : ""}?returnTo=${encodeURIComponent(returnTo)}`;
  const sortHeader = (label: string, field: SortField) => (
    <DataTableSortHeader
      label={label}
      active={query.sort === field}
      direction={query.direction}
      onClick={() =>
        setQuery((current) => {
          const fallback = { field: "id" as SortField, direction: "desc" as const, enabled: false };
          const next = cycleTableSort(
            { field: current.sort ?? fallback.field, direction: current.direction, enabled: Boolean(current.sort) },
            field,
            fallback,
          );
          return { ...current, sort: next.enabled ? next.field : undefined, direction: next.direction, page: 1 };
        })
      }
    />
  );
  const columns: DataTableColumn<ConsultationRow>[] = [
    {
      key: "id",
      header: sortHeader("ID", "id"),
      render: (r) => r.id,
    },
    { key: "date", header: sortHeader("신청일", "created_at"), render: (r) => formatLocalDateTime(r.created_at) },
    {
      key: "image",
      header: "이미지",
      render: (r) => {
        return r.image ? (
          <ConsultationPhoto
            key={`${r.image.id}:${r.image.url}`}
            consultationId={r.id}
            image={r.image}
            title={`${r.name} 회원 이미지`}
            className="size-16 shrink-0 rounded-lg border border-gray-200 bg-gray-50"
            allowPreview={false}
          />
        ) : (
          <EmptyImagePlaceholder className="size-16 shrink-0" label={`${r.name} 회원 이미지 없음`} compact />
        );
      },
    },
    { key: "name", header: "이름", render: (r) => r.name },
    { key: "gender", header: "성별", render: (r) => (r.gender === "MALE" ? "남자" : "여자") },
    { key: "birth", header: "생년월일", render: (r) => r.birth_date },
    {
      key: "categories",
      header: "관심부위",
      render: (r) => <CategoryBadgeList values={r.categories.map((category) => category.name)} />,
    },
    { key: "phone", header: "전화번호", render: (r) => r.phone },
    {
      key: "answers",
      header: sortHeader("답변 수", "answer_count"),
      render: (r) => (
        <Link
          href={href(r.id, true)}
          onClick={(e) => e.stopPropagation()}
          className="staff-data-link"
          aria-label={`${r.name} 견적서 관리, 답변 ${r.answer_count}건`}
        >
          {r.answer_count}건
        </Link>
      ),
    },
    {
      key: "approval",
      header: sortHeader("승인상태", "approval_status"),
      render: (r) => <ApprovalBadge status={r.approval_status} />,
    },
  ];
  const widths: Record<string, string> = {
    id: "w-[70px]",
    date: "w-[150px]",
    image: "w-[81px]",
    name: "w-[150px]",
    gender: "w-[60px]",
    birth: "w-[110px]",
    categories: "",
    phone: "w-[140px]",
    answers: "w-[80px]",
    approval: "w-[100px]",
  };
  const tableColumns = columns.map((column) => ({
    ...column,
    headerClassName: `px-2 py-3 text-left font-semibold text-theme-xs text-gray-600 ${widths[column.key]}`,
    cellClassName: `px-2 py-4 text-start align-top text-gray-800 ${widths[column.key]}`,
  }));
  return (
    <div className="min-w-0 space-y-4">
      <ListBoard>
        <ConsultationFilters
          initial={parseFilters(new URLSearchParams(filterKey))}
          onApply={(filters) => setQuery((current) => ({ ...current, ...filters, page: 1 }))}
          onReset={() => setQuery(parseQuery(new URLSearchParams()))}
        />
        <DataTable
          tableClassName="w-[max(100%,1270px)] table-fixed"
          columns={tableColumns}
          rows={rows}
          meta={meta}
          getRowKey={(r) => r.id}
          getRowClassName={unreadRowClass}
          loading={loading}
          loadingVariant="spinner"
          loadingLabel="비대면 상담 DB 목록 불러오는 중"
          refreshing={refreshing}
          error={error}
          emptyText="조건에 맞는 비대면 상담 신청이 없습니다."
          onGoPage={(page) => setQuery((current) => ({ ...current, page }))}
          onRowClick={(r) => router.push(href(r.id))}
        />
      </ListBoard>
    </div>
  );
}
