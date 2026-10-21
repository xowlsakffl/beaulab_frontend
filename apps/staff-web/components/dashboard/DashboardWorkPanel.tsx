"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  StatusValueBadge,
  ClipboardCheck,
  DataTable,
  ShieldAlert,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { SummaryCardsGrid, SummaryCountCard } from "@/components/common/SummaryCountCard";
import { FilterTabs } from "@/components/common/FilterTabs";
import { formatKoreaDateTime } from "@/lib/common/date-time";
import { STATUS_BADGE_COLORS } from "@/lib/common/status-badge-colors";
import { REVIEW_ALLOW_STATUS_OPTIONS, reviewAllowStatusColor } from "@/lib/common/review-status";
import { reportStatusBadgeColor } from "@/lib/common/report-status";
import { consultationApprovalStatusColor } from "@/lib/remote-consultation/types";
import type { DashboardTask, DashboardTaskGroup, DashboardWork } from "@/lib/dashboard/types";
import { useUnreadNotificationRows } from "@/hooks/notification/useUnreadNotificationRows";

const number = (value: number) => value.toLocaleString("ko-KR");

function taskStatusColor(row: DashboardTask) {
  const review = REVIEW_ALLOW_STATUS_OPTIONS.find((option) => option.label === row.status);
  if (review)
    return row.key.startsWith("remote:")
      ? consultationApprovalStatusColor(review.value)
      : reviewAllowStatusColor(review.value);
  if (row.status === "자동차단") return reportStatusBadgeColor("AUTO_BLOCKED");
  if (row.status === "신고접수") return reportStatusBadgeColor("REPORTED");
  return STATUS_BADGE_COLORS.attention;
}

const columns: DataTableColumn<DashboardTask>[] = [
  {
    key: "category",
    header: "업무",
    headerClassName: "w-[140px] px-4 max-sm:hidden",
    cellClassName: "px-4 py-2.5 text-xs whitespace-nowrap text-gray-500 max-sm:hidden",
    render: (row) => row.label,
  },
  {
    key: "content",
    header: "처리 대상",
    cellClassName: "px-3 py-2.5",
    render: (row) => (
      <div className="min-w-0 space-y-1">
        <Link
          href={row.href}
          className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-gray-700"
          onClick={(event) => event.stopPropagation()}
        >
          <span className="truncate underline decoration-gray-300 underline-offset-4">{row.title}</span>
          <span className="shrink-0 text-[11px] font-normal text-gray-400">#{row.id}</span>
        </Link>
        {row.hospital_name ? (
          <p className="truncate text-xs text-gray-500" title={row.hospital_name}>
            {row.hospital_name}
          </p>
        ) : null}
      </div>
    ),
  },
  {
    key: "status",
    header: "상태",
    headerClassName: "w-[114px] px-3",
    cellClassName: "px-3 py-2.5",
    render: (row) => <StatusValueBadge label={row.status} color={taskStatusColor(row)} />,
  },
  {
    key: "requested",
    header: "접수일시",
    headerClassName: "w-[140px] px-3 max-sm:hidden",
    cellClassName: "px-3 py-2.5 text-xs whitespace-nowrap tabular-nums text-gray-500 max-sm:hidden",
    render: (row) => <time dateTime={row.created_at ?? undefined}>{formatKoreaDateTime(row.created_at)}</time>,
  },
];

export function DashboardWorkPanel({ data }: { data: DashboardWork }) {
  const router = useRouter();
  const [tab, setTab] = useState("reviews");
  const [domain, setDomain] = useState("all");
  const sections: { value: string; label: string; groups: DashboardTaskGroup[] }[] = [
    ...(data.reviews.length ? [{ value: "reviews", label: "검수 업무", groups: data.reviews }] : []),
    ...(data.reports.length ? [{ value: "reports", label: "신고 처리", groups: data.reports }] : []),
  ];
  const selected = sections.find((item) => item.value === tab) ?? sections[0];
  const selectedDomain = selected?.groups.some((group) => group.key === domain) ? domain : "all";
  const groups = selected?.groups.filter((group) => selectedDomain === "all" || group.key === selectedDomain) ?? [];
  const rows = groups
    .flatMap((group) => group.rows)
    .sort(
      (a, b) =>
        (Date.parse(a.created_at ?? "") || 0) - (Date.parse(b.created_at ?? "") || 0) || a.key.localeCompare(b.key),
    );
  const unreadRowClass = useUnreadNotificationRows(rows, (row) => row.notification_target ?? null);
  const pending = groups.reduce((sum, group) => sum + group.pending, 0);
  const reviewing = groups.reduce((sum, group) => sum + group.reviewing, 0);
  const domainItems = selected
    ? [
        {
          value: "all",
          label: "전체",
          pending: selected.groups.reduce((sum, group) => sum + group.pending, 0),
          reviewing: selected.groups.reduce((sum, group) => sum + group.reviewing, 0),
        },
        ...selected.groups.map((group) => ({
          value: group.key,
          label: group.label,
          pending: group.pending,
          reviewing: group.reviewing,
        })),
      ]
    : [];
  const changeTab = (value: string) => {
    setTab(value);
    setDomain("all");
  };
  const summary = [
    ...(data.reviews.length
      ? [
          {
            key: "reviews",
            label: "검수 업무",
            value: data.reviews.reduce((sum, group) => sum + group.pending + group.reviewing, 0),
            icon: ClipboardCheck,
            action: () => changeTab("reviews"),
          },
        ]
      : []),
    ...(data.reports.length
      ? [
          {
            key: "reports",
            label: "신고 처리 대기",
            value: data.reports.reduce((sum, group) => sum + group.pending, 0),
            icon: ShieldAlert,
            action: () => changeTab("reports"),
          },
        ]
      : []),
  ];

  if (!summary.length)
    return <p className="px-5 py-10 text-center text-sm text-gray-400">조회할 수 있는 처리 업무가 없습니다.</p>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SummaryCardsGrid
        variant="board"
        className={`shrink-0 rounded-t-none ${summary.length === 3 ? "grid-cols-3" : summary.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}
      >
        {summary.map((item) => (
          <SummaryCountCard
            key={item.key}
            layout="board"
            label={item.label}
            value={item.value}
            unit="건"
            icon={item.icon}
            pressed={item.key === selected?.value}
            onClick={item.action}
          />
        ))}
      </SummaryCardsGrid>
      {selected ? (
        <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="처리 대기 업무">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3 pb-1">
            <div className="flex items-baseline gap-2">
              <h2 className="text-sm font-semibold text-gray-800">{selected.label}</h2>
              <span className="text-xs text-gray-400">
                {selected.value === "reviews"
                  ? `신청 ${number(pending)} · 검수 ${number(reviewing)}`
                  : `${number(pending)}건`}
              </span>
            </div>
            <div className="ml-auto flex flex-col items-end gap-1">
              {groups.length === 1 && groups[0]!.href ? (
                <Link
                  href={groups[0]!.href}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-brand-600"
                >
                  전체 보기
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-end justify-between gap-3 px-3 pb-2">
            {selected.groups.length > 1 ? (
              <FilterTabs
                ariaLabel="업무 분류"
                className="flex-1"
                items={domainItems.map((item) => ({
                  value: item.value,
                  label: item.label,
                  count: number(item.pending + item.reviewing),
                  title: `${selected.value === "reviews" ? "신청" : "처리 필요"} ${number(item.pending)}건${item.reviewing ? ` · 검수 ${number(item.reviewing)}건` : ""}`,
                }))}
                value={selectedDomain}
                onValueChange={setDomain}
              />
            ) : null}
            <span className="ml-auto flex h-9 shrink-0 items-center text-[11px] text-gray-400">
              오래된 순 · 분류별 최대 8건
            </span>
          </div>
          <div
            key={`${selected.value}:${selectedDomain}`}
            tabIndex={0}
            role="region"
            aria-label="업무 목록"
            className="flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain focus-visible:outline-brand-500 [&_[data-slot=data-table]>div>div]:overflow-visible [&>[data-slot=data-table]]:shrink-0 [&>[data-slot=data-table]]:overflow-visible [&>[data-slot=data-table]]:rounded-none"
          >
            {rows.length ? (
              <DataTable
                variant="embedded"
                stickyHeader
                columns={
                  selectedDomain === "hospitals"
                    ? columns.map((column) => (column.key === "category" ? { ...column, header: "요청 유형" } : column))
                    : groups.length > 1 || groups.some((group) => group.key === "hospitals")
                      ? columns
                      : columns.filter((column) => column.key !== "category")
                }
                rows={rows}
                getRowKey={(row) => row.key}
                getRowClassName={unreadRowClass}
                hideFooterSummary
                hideHeaderWhenEmpty
                emptyText="처리할 업무가 없습니다."
                tableClassName="w-full table-fixed"
                onRowClick={(row) => router.push(row.href)}
              />
            ) : (
              <p className="flex flex-1 items-center justify-center border-t border-gray-200 p-6 text-sm text-gray-400">
                처리할 업무가 없습니다.
              </p>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
