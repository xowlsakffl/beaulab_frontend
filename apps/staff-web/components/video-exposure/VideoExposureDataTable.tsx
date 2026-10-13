"use client";

import React from "react";
import { VideoThumbnail } from "@/components/video/list/VideoThumbnail";
import { resolveMediaAssetUrl } from "@/lib/common/media";
import {
  DataTable,
  GripVertical,
  Switch,
  StatusValueBadge,
  type DataTableColumn,
  type DataTableMeta,
} from "@beaulab/ui-admin";

import { exposureDate } from "@/lib/common/exposure";
import type { VideoRow } from "@/lib/video-exposure/types";

export function VideoExposureDataTable({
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
  rows: VideoRow[];
  active: boolean;
  keys: string[];
  loading: boolean;
  error: string | null;
  disabled: boolean;
  canEdit: boolean;
  canReorder: boolean;
  meta?: DataTableMeta;
  onPage?: (page: number) => void;
  onOpen: (row: VideoRow) => void;
  onToggle: (row: VideoRow) => void;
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
  const columns: DataTableColumn<VideoRow>[] = [
    ...(active
      ? [
          {
            key: "order",
            header: "노출순위",
            headerClassName: `${head} w-[100px]`,
            cellClassName: cell,
            render: (row: VideoRow) => (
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
      render: (row) => row.video_id,
    },
    {
      key: "image",
      header: "이미지",
      headerClassName: `${head} w-[97px] px-2`,
      cellClassName: `${cell} px-2`,
      render: (row) => <VideoThumbnail title={row.name} url={resolveMediaAssetUrl(row.image, "thumb")} />,
    },
    {
      key: "title",
      header: "동영상",
      headerClassName: head,
      cellClassName: cell,
      render: (row) => (
        <p className="line-clamp-2 font-medium break-all text-gray-900" title={row.name}>
          {row.name}
        </p>
      ),
    },
    {
      key: "hospital",
      header: "병의원",
      headerClassName: `${head} w-[160px]`,
      cellClassName: cell,
      render: (row) => <span className="line-clamp-2">{row.hospital_name ?? "-"}</span>,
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
        <div onClick={(event) => event.stopPropagation()}>
          <Switch
            checked={row.status === "ACTIVE"}
            disabled={disabled || !canEdit}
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
      tableClassName="w-[max(100%,1440px)] table-fixed"
      loading={loading}
      loadingVariant="spinner"
      error={error}
      emptyText={active ? "노출중인 동영상이 없습니다." : "미노출 동영상이 없습니다."}
      onRowClick={disabled ? undefined : onOpen}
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
