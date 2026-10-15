"use client";

import Link from "next/link";
import { ArrowUpRight, DataTable, SpinnerBlock, type DataTableColumn } from "@beaulab/ui-admin";
import { ListBoard } from "@/components/common/ListBoard";
import type { DashboardWallet } from "@/lib/dashboard/types";

type WalletRow = {
  key: "charge" | "usage" | "refund" | "grant" | "reclaim";
  label: string;
  paid: number | null | undefined;
  service: number | null | undefined;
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
    render: (row: WalletRow) =>
      row[key] == null ? (
        <span className="text-gray-400">—</span>
      ) : (
        <span className={`font-semibold break-words ${row.key === "usage" ? "text-brand-600" : "text-gray-800"}`}>
          {row[key].toLocaleString("ko-KR")}
        </span>
      ),
  })),
];

export function DashboardWalletPanel({
  data,
  loading,
  refreshing,
  error,
}: {
  data: DashboardWallet | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
}) {
  const wallet = data?.wallet;
  const paid = wallet?.rows.find((row) => row.key === "PAID");
  const service = wallet?.rows.find((row) => row.key === "SERVICE");
  const rows: WalletRow[] = [
    { key: "charge", label: "충전", paid: paid?.credit, service: null },
    { key: "usage", label: "소진", paid: paid?.usage, service: service?.usage },
    { key: "refund", label: "환불", paid: paid?.returned, service: null },
    { key: "grant", label: "적립", paid: null, service: service?.credit },
    { key: "reclaim", label: "회수", paid: null, service: service?.returned },
  ];
  return (
    <ListBoard
      className="flex h-[540px] flex-col overflow-hidden"
      role="region"
      aria-label="포인트 거래 현황"
      aria-busy={loading || refreshing}
    >
      <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 px-5 py-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 className="text-sm font-semibold text-gray-800">포인트 거래 현황</h2>
          <span className="text-xs text-gray-400">단위 P</span>
        </div>
        {wallet?.href ? (
          <Link
            href={wallet.href}
            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-brand-600"
          >
            내역 보기 <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 px-5 pb-3 text-xs text-gray-500">
        <span>이번 달</span>
        {data ? (
          <span className="tabular-nums">
            {data.start_date} ~ {data.end_date}
          </span>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="border-t border-gray-200 px-5 py-3 text-xs text-error-500">
          {error}
          {wallet ? " 이전 조회 결과를 표시합니다." : ""}
        </p>
      ) : null}
      {loading ? (
        <SpinnerBlock className="min-h-0 flex-1" label="포인트 거래 현황 불러오는 중" />
      ) : wallet ? (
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
      ) : null}
      <p className="shrink-0 border-t border-gray-200 px-5 py-3 text-[11px] leading-4 text-gray-400">
        완료된 거래 기준
      </p>
    </ListBoard>
  );
}
