"use client";

import { Button, Card, DataTable, Pagination, type DataTableColumn, type DataTableMeta } from "@beaulab/ui-admin";
import { AddCircleButton } from "@/components/common/AddCircleButton";

export type AdminNotesCardItem = {
  id?: number | string | null;
  note?: string | null;
  creator_name?: string | null;
  created_at?: string | null;
};

type AdminNotesCardProps<TNote extends AdminNotesCardItem> = {
  notes: TNote[];
  meta?: DataTableMeta | null;
  page?: number;
  onPageChange?: (page: number) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onAdd?: (() => void) | null;
  formatDateTime: (value?: string | null) => string;
  className?: string;
};

export function AdminNotesCard<TNote extends AdminNotesCardItem>({
  notes,
  meta,
  page = 1,
  onPageChange,
  loading = false,
  error = null,
  onRetry,
  onAdd,
  formatDateTime,
  className,
}: AdminNotesCardProps<TNote>) {
  const rows = notes.map((note, index) => ({ ...note, rowKey: note.id ?? `${note.created_at ?? "unknown"}-${index}` }));
  const columns: DataTableColumn<(typeof rows)[number]>[] = [
    {
      key: "created_at",
      header: "일시",
      headerClassName: "w-32 px-3 text-left",
      cellClassName: "px-3 text-xs text-gray-600 break-words",
      render: (note) => formatDateTime(note.created_at),
    },
    {
      key: "creator",
      header: "담당자",
      headerClassName: "w-22 px-3 text-left",
      cellClassName: "px-3 text-xs text-gray-600 break-words",
      render: (note) => note.creator_name || "-",
    },
    {
      key: "note",
      header: "내용",
      cellClassName: "px-3 text-xs text-gray-600 break-words whitespace-pre-wrap",
      render: (note) => note.note || "-",
    },
  ];
  return (
    <Card className={className}>
      <div className="mb-5 flex min-h-5 items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-gray-900">관리자 메모</h3>
        {onAdd ? <AddCircleButton label="관리자 메모 추가" onClick={onAdd} /> : null}
      </div>
      <div className="max-h-64 overflow-y-auto" aria-busy={loading}>
        <DataTable
          variant="embedded"
          tableClassName="w-full table-fixed"
          columns={columns}
          rows={rows}
          getRowKey={(note) => note.rowKey}
          loading={loading}
          skeletonRows={2}
          error={error}
          emptyText="등록된 관리자 메모가 없습니다."
          emptyTextClassName="text-xs"
          hideHeaderWhenEmpty
        />
      </div>
      {meta && meta.last_page > 1 && onPageChange ? (
        <div className="flex justify-center pt-3">
          <Pagination currentPage={page} totalPages={meta.last_page} onPageChange={onPageChange} disabled={loading} />
        </div>
      ) : null}
      {!loading && error && onRetry ? (
        <div className="flex justify-center pt-3">
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>
            다시 시도
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
