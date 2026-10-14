"use client";

import Link from "next/link";
import { ArrowUpRight, DataTable, type DataTableColumn } from "@beaulab/ui-admin";
import { ListBoard } from "@/components/common/ListBoard";
import type { DashboardMetrics } from "@/lib/dashboard/types";

type WalletRow = {
  key: "credit" | "usage" | "returned" | "adjustment";
  label: string;
  paid: number | undefined;
  service: number | undefined;
};

const columns: DataTableColumn<WalletRow>[] = [
  {
    key: "label",
    header: "구분",
    headerClassName: "w-[100px] px-4 text-left",
    cellClassName: "px-4 py-3 text-xs whitespace-nowrap text-gray-500",
    render: (row) => row.label,
  },
  ...(["paid", "service"] as const).map((key) => ({
    key,
    header: key === "paid" ? "유상" : "서비스",
    headerClassName: "px-3 text-right whitespace-nowrap",
    cellClassName: "px-3 py-3 text-right text-[13px] tabular-nums",
    render: (row: WalletRow) => (
      <span className={`font-semibold break-words ${row.key === "usage" ? "text-brand-600" : "text-gray-800"}`}>
        {row[key]?.toLocaleString("ko-KR") ?? "-"}
      </span>
    ),
  })),
];

export function DashboardWalletPanel({ data, refreshing }: { data: DashboardMetrics; refreshing: boolean }) {
  const wallet = data.wallet;
  if (!wallet) return null;
  const paid = wallet.rows.find((row) => row.key === "PAID");
  const service = wallet.rows.find((row) => row.key === "SERVICE");
  const rows: WalletRow[] = [
    { key: "credit", label: "충전 / 지급", paid: paid?.credit, service: service?.credit },
    { key: "usage", label: "사용", paid: paid?.usage, service: service?.usage },
    { key: "returned", label: "환불 / 회수", paid: paid?.returned, service: service?.returned },
    { key: "adjustment", label: "정정", paid: paid?.adjustment, service: service?.adjustment },
  ];
  return (
    <ListBoard
      className="flex h-[540px] flex-col overflow-hidden"
      role="region"
      aria-label="포인트 거래 현황"
      aria-busy={refreshing}
    >
      <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-800">포인트 거래 현황</h2>
        {wallet.href ? (
          <Link
            href={wallet.href}
            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-brand-600"
          >
            내역 보기 <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 px-5 pb-3 text-xs text-gray-400">
        <span>
          {data.start_date} ~ {data.end_date}
        </span>
        <span>단위 P</span>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="포인트 거래 목록"
        className="min-h-0 flex-1 overflow-auto overscroll-contain border-t border-gray-200 focus-visible:outline-brand-500 [&_[data-slot=data-table]>div>div]:overflow-visible [&>[data-slot=data-table]]:overflow-visible [&>[data-slot=data-table]]:rounded-none"
      >
        <DataTable
          variant="embedded"
          stickyHeader
          columns={columns}
          rows={rows}
          getRowKey={(row) => row.key}
          hideFooterSummary
          tableClassName="w-full table-fixed"
        />
      </div>
      <p className="shrink-0 border-t border-gray-200 px-5 py-3 text-[11px] leading-4 text-gray-400">
        완료된 거래 기준 · 정정은 복구 및 재차감 순액
      </p>
    </ListBoard>
  );
}
