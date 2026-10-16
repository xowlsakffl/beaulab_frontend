"use client";

import React from "react";
import {
  ArrowDown,
  ArrowUp,
  DataTable,
  DeleteIconButton,
  HelpPopover,
  Pencil,
  Switch,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { TableDragHandle, tableDropIndicatorClassName } from "@/components/common/TableDragHandle";
import type { ManagedCategory } from "@/lib/category-management/types";

type Props = {
  rows: ManagedCategory[];
  selectedId?: number;
  highlightedId: number | null;
  showPath?: boolean;
  hierarchical: boolean;
  saving: boolean;
  canManage: boolean;
  canStatus: boolean;
  emptyText: string;
  onEdit: (row: ManagedCategory) => void;
  onSelect: (row: ManagedCategory) => void;
  onStatusChange: (row: ManagedCategory, checked: boolean) => void;
  onDelete: (row: ManagedCategory) => void;
  onReorder: (rows: ManagedCategory[], fromId: number, toId: number) => void;
};

export function CategoryTable({
  rows,
  selectedId,
  highlightedId,
  showPath = false,
  hierarchical,
  saving,
  canManage,
  canStatus,
  emptyText,
  onEdit,
  onSelect,
  onStatusChange,
  onDelete,
  onReorder,
}: Props) {
  const dragId = React.useRef<number | null>(null);
  const [dropId, setDropId] = React.useState<number | null>(null);
  const canReorder = canManage && !showPath;
  const columns: DataTableColumn<ManagedCategory>[] = [
    ...(canReorder
      ? [
          {
            key: "drag",
            header: <span className="sr-only">순서 이동</span>,
            headerClassName: "w-10 px-1 text-left",
            cellClassName: "px-1 [&_button:disabled]:opacity-100",
            render: (row: ManagedCategory) => (
              <TableDragHandle
                disabled={saving}
                aria-label={`${row.name} 순서 이동`}
                title="순서 이동"
                onDragStart={(event) => {
                  dragId.current = row.id;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", String(row.id));
                }}
                onDragEnd={() => {
                  dragId.current = null;
                  setDropId(null);
                }}
              />
            ),
          },
        ]
      : []),
    {
      key: "name",
      header: "분류명",
      headerClassName: "px-3 text-left",
      cellClassName: "px-3",
      render: (row) => (
        <div className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <span className="block text-sm font-medium break-words text-gray-800">
              {showPath ? row.full_path : row.name}
            </span>
            <span className="text-xs text-gray-400">
              {!hierarchical && row.group_code && (
                <span className="mr-1">{row.group_code === "SURGERY" ? "성형" : "쁘띠"}</span>
              )}
              사용 {row.assignment_count}건
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: (
        <div className="flex items-center gap-1 whitespace-nowrap">
          사용여부
          <HelpPopover label="카테고리 사용여부 안내">
            켜면 새로 등록하거나 분류를 변경할 때 선택할 수 있습니다. 꺼도 기존 데이터의 분류와 앱 메뉴 연결은
            유지됩니다. 상위 분류가 꺼져 있으면 하위 분류도 등록할 때 선택할 수 없습니다.
          </HelpPopover>
        </div>
      ),
      headerClassName: "w-[92px] px-2 text-left",
      cellClassName: "px-2",
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Switch
            checked={row.status === "ACTIVE"}
            disabled={saving || !canStatus}
            ariaLabel={`${row.name} 사용여부`}
            onChange={(checked) => onStatusChange(row, checked)}
          />
          {row.status === "ACTIVE" && !row.active && (
            <span className="mt-1 block text-[11px] text-warning-600">상위 분류 중지</span>
          )}
        </div>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "관리",
            headerClassName: "w-36 px-2 text-left",
            cellClassName: "px-2",
            render: (row: ManagedCategory) => {
              const index = rows.findIndex((item) => item.id === row.id);
              return (
                <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                  {canReorder &&
                    [
                      { direction: -1, Icon: ArrowUp, label: "위로" },
                      { direction: 1, Icon: ArrowDown, label: "아래로" },
                    ].map(({ direction, Icon, label }) => {
                      const target = rows[index + direction];
                      return (
                        <button
                          key={direction}
                          type="button"
                          title={label}
                          aria-label={`${row.name} ${label}`}
                          disabled={!target || target.group_code !== row.group_code}
                          aria-disabled={saving || !target || target.group_code !== row.group_code}
                          className="inline-flex size-7 shrink-0 items-center justify-center rounded text-gray-400 hover:text-gray-700 focus-visible:outline-brand-500 disabled:opacity-30"
                          onClick={() => {
                            if (!saving && target) onReorder(rows, row.id, target.id);
                          }}
                        >
                          <Icon className="size-3.5" />
                        </button>
                      );
                    })}
                  <button
                    type="button"
                    title="수정"
                    aria-label={`${row.name} 수정`}
                    disabled={saving}
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded text-gray-400 hover:text-gray-700 focus-visible:outline-brand-500"
                    onClick={() => onEdit(row)}
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <DeleteIconButton
                    aria-label={`${row.name} 삭제`}
                    title="삭제"
                    disabled={saving}
                    className="disabled:opacity-100"
                    onClick={() => onDelete(row)}
                  />
                </div>
              );
            },
          },
        ]
      : []),
  ];

  return (
    <div className="-mb-px">
      <DataTable
        variant="embedded"
        stickyHeader
        hideFooterSummary
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.id}
        tableClassName="w-full table-fixed"
        emptyText={emptyText}
        emptyTextClassName="text-xs"
        onRowClick={
          hierarchical
            ? (row) => {
                if (!saving) onSelect(row);
              }
            : undefined
        }
        getRowClassName={(row) =>
          [
            "transition-colors duration-500 motion-reduce:transition-none hover:bg-gray-50",
            row.id === highlightedId
              ? "bg-emerald-50/90 hover:bg-emerald-50/90"
              : row.id === selectedId
                ? "bg-brand-50 hover:bg-brand-50"
                : "",
            dropId === row.id ? tableDropIndicatorClassName("before") : "",
          ].join(" ")
        }
        getRowProps={(row) => ({
          onDragOver: (event) => {
            const source = rows.find((item) => item.id === dragId.current);
            if (!saving && source && source.parent_id === row.parent_id && source.group_code === row.group_code) {
              event.preventDefault();
              setDropId(row.id);
            }
          },
          onDrop: (event) => {
            event.preventDefault();
            if (!saving && dragId.current) onReorder(rows, dragId.current, row.id);
            dragId.current = null;
            setDropId(null);
          },
        })}
      />
    </div>
  );
}
