import React from "react";
import { DeleteIconButton } from "@beaulab/ui-admin";
import { useQnaDrag } from "@/hooks/hospital-chatbot/useQnaDrag";
import type { QnaMove } from "@/lib/hospital-chatbot/qna-drag";
import {
  ChevronDown,
  ChevronRight,
  DataTable,
  DataTableSortHeader,
  StatusValueBadge,
  type DataTableColumn,
} from "@beaulab/ui-admin";

import type {
  HospitalChatbotQnaRow,
  HospitalChatbotQnaTreeItem,
  HospitalChatbotQnaSortField,
  HospitalChatbotQnaSortState,
} from "@/lib/hospital-chatbot/qna";

const COLLAPSED_STORAGE_KEY = "hospital-chatbot:qnas:collapsed:v1";

function buildColumns(
  sortState: HospitalChatbotQnaSortState,
  onToggleSort: (field: HospitalChatbotQnaSortField) => void,
  parentIds: Set<number>,
  collapsedIds: Set<number>,
  onToggleCollapse: (id: number) => void,
): DataTableColumn<HospitalChatbotQnaRow>[] {
  const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
  const cellClass = "px-3 py-3 text-start align-middle";
  const sortHeader = (field: HospitalChatbotQnaSortField, label: string) => (
    <DataTableSortHeader
      label={label}
      active={sortState.enabled && sortState.field === field}
      direction={sortState.direction}
      onClick={() => onToggleSort(field)}
    />
  );

  return [
    {
      key: "id",
      header: sortHeader("id", "ID"),
      headerClassName: `${headerClass} w-[80px]`,
      cellClassName: `${cellClass} text-gray-600`,
      render: (row) => row.id,
    },
    {
      key: "question",
      header: sortHeader("question", "질문 / 버튼명"),
      headerClassName: `${headerClass} w-[400px]`,
      cellClassName: cellClass,
      render: (row) => (
        <div className="flex min-w-0 items-center gap-2" style={{ paddingLeft: ((row.depth ?? 1) - 1) * 28 }}>
          {parentIds.has(row.id) ? (
            <button
              type="button"
              className="flex size-6 shrink-0 items-center justify-center rounded text-gray-500 hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-brand-300"
              aria-label={`${row.question} ${collapsedIds.has(row.id) ? "펼치기" : "접기"}`}
              aria-expanded={!collapsedIds.has(row.id)}
              title={collapsedIds.has(row.id) ? "하위 질문 펼치기" : "하위 질문 접기"}
              onClick={(event) => {
                event.stopPropagation();
                onToggleCollapse(row.id);
              }}
            >
              {collapsedIds.has(row.id) ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}
            </button>
          ) : (
            <span className="size-6 shrink-0" aria-hidden />
          )}
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
              (row.depth ?? 1) === 1
                ? "bg-gray-100 text-gray-600"
                : row.depth === 2
                  ? "bg-blue-50 text-blue-700"
                  : "bg-teal-50 text-teal-700"
            }`}
          >
            {row.depth ?? 1}단
          </span>
          <span
            className="line-clamp-2 min-w-0 font-medium break-words text-gray-900"
            title={[row.parentPath, row.question].filter(Boolean).join(" > ")}
          >
            {row.question}
          </span>
        </div>
      ),
    },
    {
      key: "answer",
      header: "답변",
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (row) => (
        <span className="line-clamp-2 break-words text-gray-600" title={row.answer}>
          {row.answer.replace(/\s+/g, " ") || "-"}
        </span>
      ),
    },
    {
      key: "status",
      header: sortHeader("status", "노출 상태"),
      headerClassName: `${headerClass} w-[110px]`,
      cellClassName: cellClass,
      render: (row) => (
        <StatusValueBadge
          label={row.status === "ACTIVE" ? "노출" : "미노출"}
          color={row.status === "ACTIVE" ? "success" : "gray"}
        />
      ),
    },
    {
      key: "updatedAt",
      header: sortHeader("updated_at", "수정일"),
      headerClassName: `${headerClass} w-[135px]`,
      cellClassName: `${cellClass} whitespace-nowrap text-gray-500`,
      render: (row) => row.updatedAt,
    },
  ];
}

type HospitalChatbotQnaTableProps = {
  canMove: boolean;
  canDelete: boolean;
  onDelete: (row: HospitalChatbotQnaRow) => void;
  deleteDisabled?: boolean;
  toolbar: React.ReactNode;
  treeItems: HospitalChatbotQnaTreeItem[];
  moveDisabled: boolean;
  onMove: (id: number, move: QnaMove) => void;
  rows: HospitalChatbotQnaRow[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  highlightedRowId: number | null;
  sortState: HospitalChatbotQnaSortState;
  onToggleSort: (field: HospitalChatbotQnaSortField) => void;
  onRowClick: (row: HospitalChatbotQnaRow) => void;
};

export function HospitalChatbotQnaTable({
  canMove,
  canDelete,
  onDelete,
  deleteDisabled,
  treeItems,
  moveDisabled,
  onMove,
  highlightedRowId,
  sortState,
  onToggleSort,
  ...props
}: HospitalChatbotQnaTableProps) {
  const [savedCollapsedIds, setCollapsedIds] = React.useState<Set<number> | null>(null);
  const collapsedIds =
    savedCollapsedIds ??
    new Set([
      ...treeItems.flatMap((item) => (item.parent_id == null ? [] : [item.parent_id])),
      ...props.rows.flatMap((row) => row.ancestorIds ?? []),
    ]);
  React.useEffect(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(COLLAPSED_STORAGE_KEY) ?? "null");
      if (Array.isArray(saved)) {
        setCollapsedIds(new Set(saved.filter((id): id is number => Number.isSafeInteger(id) && id > 0)));
      }
    } catch {
      // 저장소 접근이 제한되거나 값이 손상돼도 접기 기능은 유지한다.
    }
  }, []);
  const rowIds = new Set(props.rows.map((row) => row.id));
  const parentIds = new Set(props.rows.flatMap((row) => (row.parentId == null ? [] : [row.parentId])));
  const visibleRows = props.rows.filter(
    (row) => !(row.ancestorIds ?? []).some((id) => rowIds.has(id) && collapsedIds.has(id)),
  );
  const toggleCollapse = (id: number) => {
    const next = new Set(collapsedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCollapsedIds(next);
    try {
      window.localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify([...next]));
    } catch {
      // 저장할 수 없는 브라우저에서도 현재 화면의 접힘 상태는 유지한다.
    }
  };
  const drag = useQnaDrag(treeItems, moveDisabled, onMove);
  const columns = [
    {
      key: "move",
      header: "",
      headerClassName: "w-12",
      cellClassName: "px-3 py-3 align-middle",
      render: drag.renderHandle,
    },
    ...buildColumns(sortState, onToggleSort, parentIds, collapsedIds, toggleCollapse),
    {
      key: "delete",
      header: "삭제",
      headerClassName: "w-16 px-3 py-3 text-center text-theme-xs font-semibold text-gray-600",
      cellClassName: "px-3 py-3 text-center align-middle",
      render: (row: HospitalChatbotQnaRow) => (
        <DeleteIconButton
          title="Q&A 삭제"
          aria-label={`${row.question} 삭제`}
          disabled={deleteDisabled}
          onClick={(event) => {
            event.stopPropagation();
            onDelete(row);
          }}
        />
      ),
    },
  ];

  return (
    <DataTable
      {...props}
      rows={visibleRows}
      meta={null}
      footerLeft={
        props.loading || props.error ? undefined : (
          <div className="text-sm text-gray-500">총 {props.rows.length.toLocaleString()}개</div>
        )
      }
      getRowProps={drag.getRowProps}
      tableClassName="w-full min-w-[1180px] table-fixed"
      columns={columns.filter((column) => (column.key !== "move" || canMove) && (column.key !== "delete" || canDelete))}
      getRowKey={(row) => row.id}
      getRowClassName={(row) =>
        [
          row.id === highlightedRowId
            ? "bg-brand-50"
            : row.depth === 2
              ? "bg-blue-50/30"
              : (row.depth ?? 1) >= 3
                ? "bg-teal-50/40"
                : "bg-white",
          drag.getRowClassName(row),
        ].join(" ")
      }
      loadingVariant="spinner"
      loadingLabel="챗봇 Q&A 목록 불러오는 중"
      emptyText="조건에 맞는 Q&A가 없습니다."
    />
  );
}
