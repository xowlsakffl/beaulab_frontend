"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Building2, StatusValueBadge } from "@beaulab/ui-admin";
import { FilterTabs } from "@/components/common/FilterTabs";
import { ListBoard } from "@/components/common/ListBoard";
import { formatKoreaDateTime } from "@/lib/common/date-time";
import type { DashboardWork } from "@/lib/dashboard/types";
import { formatWaitingDuration, HOSPITAL_CHATBOT_CONSULTATION_STATUSES } from "@/lib/hospital-chatbot/consultations";
import { useUnreadNotificationRows } from "@/hooks/notification/useUnreadNotificationRows";

export function DashboardConsultationsPanel({
  chat,
  asOf,
  refreshing,
}: {
  chat: NonNullable<DashboardWork["consultations"]>;
  asOf: string;
  refreshing: boolean;
}) {
  const [statusFilter, setStatusFilter] = useState<"WAITING" | "CONNECTED">("WAITING");
  const rows = chat.rows.filter((row) => row.status === statusFilter);
  const unreadRowClass = useUnreadNotificationRows(rows, "hospital_chatbot_consultation");
  const waitingTime = (date: string) =>
    formatWaitingDuration(Math.max(0, (Date.parse(asOf) - Date.parse(date)) / 1000));

  return (
    <ListBoard
      className="flex h-[540px] flex-col overflow-hidden"
      role="region"
      aria-label="상담 현황"
      aria-busy={refreshing}
    >
      <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-800">상담 현황</h2>
        <Link
          href="/hospital-chatbot/consultations"
          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-brand-600"
        >
          전체 보기 <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <FilterTabs
        ariaLabel="상담 현황 상태"
        className="shrink-0 border-b border-gray-200 px-3 py-2"
        items={[
          { value: "WAITING", label: "대기", count: `${chat.waiting.toLocaleString("ko-KR")}건` },
          { value: "CONNECTED", label: "상담 중", count: `${chat.connected_mine.toLocaleString("ko-KR")}건` },
        ]}
        value={statusFilter}
        onValueChange={setStatusFilter}
      />
      <div
        key={statusFilter}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain focus-visible:outline-brand-500"
        tabIndex={0}
        role="region"
        aria-label="상담 목록"
      >
        <ul className="shrink-0 divide-y divide-gray-100">
          {rows.map((row) => {
            const status = HOSPITAL_CHATBOT_CONSULTATION_STATUSES.find((item) => item.value === row.status);
            return (
              <li key={row.id}>
                <Link
                  href={row.href}
                  className={`flex min-h-28 items-center gap-3.5 px-4 py-4 transition-colors focus-visible:outline-brand-500 ${unreadRowClass(row) ?? "hover:bg-gray-50"}`}
                >
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-full border border-gray-100 bg-gray-50">
                    <Building2 className="size-6 text-gray-400" aria-hidden="true" />
                  </span>
                  <span className="block min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-gray-800" title={row.hospital_name}>
                      {row.hospital_name}
                    </span>
                    <span className="mt-1.5 block truncate text-sm leading-5 text-gray-500" title={row.message}>
                      {row.message || "상담을 요청했습니다"}
                    </span>
                    <span className="mt-2 flex min-h-6 items-center justify-between gap-2">
                      <span className="min-w-0 truncate text-xs text-gray-400">
                        {row.status === "WAITING" ? `${waitingTime(row.requested_at)} 대기` : "내 담당 상담"}
                      </span>
                      <StatusValueBadge label={status?.label ?? row.status} color={status?.color ?? "gray"} />
                    </span>
                    <span className="mt-1 block text-[11px] text-gray-400">
                      요청 <time dateTime={row.requested_at}>{formatKoreaDateTime(row.requested_at)}</time>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {!rows.length ? (
          <p className="flex flex-1 items-center justify-center px-5 py-10 text-center text-sm text-gray-400">
            {statusFilter === "WAITING" ? "대기 중인 상담이 없습니다." : "진행 중인 내 상담이 없습니다."}
          </p>
        ) : null}
      </div>
    </ListBoard>
  );
}
