"use client";

import React from "react";
import Image from "next/image";
import {
  DataTable,
  GripVertical,
  ImageIcon,
  Switch,
  StatusValueBadge,
  type DataTableColumn,
  type DataTableMeta,
} from "@beaulab/ui-admin";
import { resolveMediaAssetUrl } from "@/lib/common/media";
import { exposureDate } from "@/lib/common/exposure";
import type { EventRow } from "@/lib/event-exposure/types";

export function EventExposureDataTable({
  rows,
  active,
  keys,
  loading,
  error,
  disabled,
  canEdit,
  canReorder,
  meta,
  onPage,
  onOpen,
  onToggle,
  onMove,
}: {
  rows: EventRow[];
  active: boolean;
  keys: string[];
  loading: boolean;
  error: string | null;
  disabled: boolean;
  canEdit: boolean;
  canReorder: boolean;
  meta?: DataTableMeta;
  onPage?: (page: number) => void;
  onOpen: (row: EventRow) => void;
  onToggle: (row: EventRow) => void;
  onMove: (from: string, to: string, edge: "before" | "after") => void;
}) {
  const [dragged, setDragged] = React.useState<string | null>(null);
  const [drop, setDrop] = React.useState<{ key: string; edge: "before" | "after" } | null>(null);
  const dropEdge = (event: React.DragEvent<HTMLTableRowElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return event.clientY < bounds.top + bounds.height / 2 ? ("before" as const) : ("after" as const);
  };
  const head = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
  const cell = "px-3 py-4 text-theme-sm text-gray-700 align-middle";
  const columns: DataTableColumn<EventRow>[] = [
    ...(active
      ? [
          {
            key: "order",
            header: "노출순위",
            headerClassName: `${head} w-[100px]`,
            cellClassName: cell,
            render: (row: EventRow) => (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  draggable={canReorder && !disabled}
                  disabled={!canReorder || disabled}
                  aria-label={`${row.name} 순서 변경`}
                  title="드래그 또는 위·아래 화살표 키로 순서 변경"
                  className="flex size-7 items-center justify-center text-gray-400 enabled:cursor-grab enabled:hover:text-brand-500 disabled:opacity-30"
                  onClick={(event) => event.stopPropagation()}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    const tr = event.currentTarget.closest("tr");
                    if (tr) event.dataTransfer.setDragImage(tr, 20, tr.getBoundingClientRect().height / 2);
                    event.dataTransfer.setData("text/plain", row.source_key);
                    setDragged(row.source_key);
                  }}
                  onDragEnd={() => {
                    setDragged(null);
                    setDrop(null);
                  }}
                  onKeyDown={(event) => {
                    if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
                    event.preventDefault();
                    event.stopPropagation();
                    const target = keys[keys.indexOf(row.source_key) + (event.key === "ArrowUp" ? -1 : 1)];
                    if (target) onMove(row.source_key, target, event.key === "ArrowUp" ? "before" : "after");
                  }}
                >
                  <GripVertical className="size-4" />
                </button>
                <span className="tabular-nums">{keys.indexOf(row.source_key) + 1}</span>
              </div>
            ),
          },
        ]
      : []),
    {
      key: "id",
      header: "ID",
      headerClassName: `${head} w-[72px]`,
      cellClassName: cell,
      render: (row) => row.event_id,
    },
    {
      key: "title",
      header: "이벤트",
      headerClassName: head,
      cellClassName: cell,
      render: (row) => {
        const src = resolveMediaAssetUrl(row.image);
        return (
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
              {src ? (
                <Image src={src} alt="" width={80} height={80} unoptimized className="size-full object-cover" />
              ) : (
                <ImageIcon className="size-5 text-gray-300" />
              )}
            </div>
            <div className="min-w-0">
              <p className="mb-1 text-xs text-gray-500">
                {row.hospital_name ?? "-"}
                {row.is_ad ? " · 광고" : ""}
              </p>
              <p className="line-clamp-2 font-medium break-all text-gray-900" title={row.name}>
                {row.name}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "period",
      header: "게시기간",
      headerClassName: `${head} w-[330px]`,
      cellClassName: `${cell} whitespace-nowrap text-xs tabular-nums`,
      render: (row) => (
        <>
          {exposureDate(row.start_at)} ~ {exposureDate(row.end_at)}
        </>
      ),
    },
    {
      key: "exposure_status",
      header: "노출상태",
      headerClassName: `${head} w-[100px]`,
      cellClassName: cell,
      render: (row) => (
        <StatusValueBadge
          label={
            { UPCOMING: "노출예정", ACTIVE: "노출중", SUSPENDED: "노출중지", PRIVATE: "비공개", ENDED: "노출종료" }[
              row.exposure_status
            ]
          }
          color={
            row.exposure_status === "ACTIVE"
              ? "success"
              : row.exposure_status === "SUSPENDED"
                ? "error"
                : row.exposure_status === "UPCOMING"
                  ? "warning"
                  : "light"
          }
        />
      ),
    },
    {
      key: "clicks",
      header: "클릭수",
      headerClassName: `${head} w-[80px]`,
      cellClassName: cell,
      render: (row) => row.click_count.toLocaleString(),
    },
    {
      key: "status",
      header: "공개여부",
      headerClassName: `${head} w-[100px]`,
      cellClassName: cell,
      render: (row) => (
        <div className={row.is_ad ? "opacity-40" : undefined} onClick={(event) => event.stopPropagation()}>
          <Switch
            checked={row.is_ad || row.status === "ACTIVE"}
            disabled={row.is_ad || disabled || !canEdit}
            ariaLabel={`${row.name} 공개여부`}
            onChange={() => onToggle(row)}
          />
        </div>
      ),
    },
    {
      key: "manager",
      header: "담당자",
      headerClassName: `${head} w-[100px]`,
      cellClassName: cell,
      render: (row) => row.manager_name ?? "-",
    },
  ];
  return (
    <DataTable
      title={active ? "노출중" : "미노출"}
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.source_key}
      tableClassName="w-full min-w-[1240px] table-fixed"
      loading={loading}
      loadingVariant="spinner"
      error={error}
      emptyText={active ? "노출중인 이벤트가 없습니다." : "미노출 이벤트가 없습니다."}
      onRowClick={disabled ? undefined : onOpen}
      isRowClickable={(row) => !row.is_ad}
      getRowClassName={(row) =>
        [
          dragged === row.source_key ? "opacity-40" : "",
          drop?.key === row.source_key
            ? drop.edge === "before"
              ? "[&>td]:shadow-[inset_0_2px_0_var(--color-brand-500)]"
              : "[&>td]:shadow-[inset_0_-2px_0_var(--color-brand-500)]"
            : "",
        ].join(" ")
      }
      getRowProps={(row) => ({
        onDragOver: (event) => {
          if (canReorder && dragged && dragged !== row.source_key && !disabled) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            setDrop({ key: row.source_key, edge: dropEdge(event) });
          }
        },
        onDrop: (event) => {
          event.preventDefault();
          if (canReorder && dragged && !disabled) onMove(dragged, row.source_key, dropEdge(event));
          setDragged(null);
          setDrop(null);
        },
      })}
      meta={meta}
      onGoPage={onPage}
      refreshing={disabled}
      hideFooterSummary
      footerLeft={<span className="text-xs text-gray-500">총 {(meta?.total ?? rows.length).toLocaleString()}개</span>}
    />
  );
}
