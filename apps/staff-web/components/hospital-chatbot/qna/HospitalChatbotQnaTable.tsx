import React from "react";
import {
  DataTable,
  DataTableSortHeader,
  StatusValueBadge,
  type DataTableColumn,
  type DataTableMeta,
} from "@beaulab/ui-admin";

import type {
  HospitalChatbotQnaRow,
  HospitalChatbotQnaSortField,
  HospitalChatbotQnaSortState,
} from "@/lib/hospital-chatbot/qna";

function buildColumns(
  sortState: HospitalChatbotQnaSortState,
  onToggleSort: (field: HospitalChatbotQnaSortField) => void,
): DataTableColumn<HospitalChatbotQnaRow>[] {
  const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
  const cellClass = "px-3 py-4 text-start align-top";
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
      key: "sortOrder",
      header: sortHeader("sort_order", "순서"),
      headerClassName: `${headerClass} w-[84px]`,
      cellClassName: `${cellClass} text-gray-600`,
      render: (row) => row.sortOrder,
    },
    {
      key: "category",
      header: sortHeader("category", "폴더"),
      headerClassName: `${headerClass} w-[150px]`,
      cellClassName: cellClass,
      render: (row) => <span className="font-medium text-gray-700">{row.folderName}</span>,
    },
    {
      key: "question",
      header: sortHeader("question", "질문"),
      headerClassName: `${headerClass} w-[360px]`,
      cellClassName: cellClass,
      render: (row) => (
        <span className="line-clamp-2 block font-medium break-words text-gray-900" title={row.question}>
          {row.question}
        </span>
      ),
    },
    {
      key: "answer",
      header: "답변",
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (row) => (
        <span className="line-clamp-2 block whitespace-pre-line text-gray-600" title={row.answer}>
          {row.answer}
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
  rows: HospitalChatbotQnaRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  highlightedRowId: number | null;
  sortState: HospitalChatbotQnaSortState;
  onToggleSort: (field: HospitalChatbotQnaSortField) => void;
  onGoPage: (page: number) => void;
  onRowClick: (row: HospitalChatbotQnaRow) => void;
};

export function HospitalChatbotQnaTable({
  highlightedRowId,
  sortState,
  onToggleSort,
  ...props
}: HospitalChatbotQnaTableProps) {
  const columns = React.useMemo(() => buildColumns(sortState, onToggleSort), [onToggleSort, sortState]);

  return (
    <DataTable
      {...props}
      tableClassName="w-full min-w-[1180px] table-fixed"
      columns={columns}
      getRowKey={(row) => row.id}
      getRowClassName={(row) => (row.id === highlightedRowId ? "bg-emerald-50/90" : undefined)}
      loadingVariant="spinner"
      loadingLabel="챗봇 Q&A 목록 불러오는 중"
      emptyText="조건에 맞는 Q&A가 없습니다."
    />
  );
}
