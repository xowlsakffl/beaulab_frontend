import React from "react";
import {
  DataTable,
  DataTableSortHeader,
  StatusValueBadge,
  type DataTableColumn,
  type DataTableMeta,
} from "@beaulab/ui-admin";
import { formatLocalDateTime } from "@/lib/common/date-time";
import { hospitalStatusBadgeColor } from "@/lib/hospital/list";
import {
  VIDEO_CONSENTS_PER_PAGE,
  type VideoConsentRow,
  type VideoConsentSort,
  type VideoConsentSortField,
} from "@/lib/video-consent/list";

type Props = {
  rows: VideoConsentRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  sort: VideoConsentSort;
  onToggleSort: (field: VideoConsentSortField) => void;
  onGoPage: (page: number) => void;
};

export function VideoConsentsDataTable({
  rows,
  meta,
  loading,
  refreshing,
  error,
  sort,
  onToggleSort,
  onGoPage,
}: Props) {
  const columns = React.useMemo<DataTableColumn<VideoConsentRow>[]>(() => {
    const column = (
      key: VideoConsentSortField,
      label: string,
      width: string,
      render: (row: VideoConsentRow) => React.ReactNode,
    ): DataTableColumn<VideoConsentRow> => ({
      key,
      header: (
        <DataTableSortHeader
          label={label}
          active={sort.enabled && sort.field === key}
          direction={sort.direction}
          onClick={() => onToggleSort(key)}
        />
      ),
      headerClassName: `px-4 py-3 text-left font-semibold text-theme-xs text-gray-600 ${width}`,
      cellClassName: "px-4 py-4 text-start text-theme-sm text-gray-700 align-middle",
      render,
    });
    return [
      column("id", "HID", "w-[8%]", (row) => row.id),
      column("name", "병의원", "w-[24%]", (row) => (
        <span className="block font-medium break-words text-gray-800">{row.name}</span>
      )),
      column("department", "분과", "w-[12%]", (row) => row.department_label),
      column("total_video_count", "총 동영상", "w-[14%]", (row) => row.total_video_count.toLocaleString()),
      column("visible_video_count", "노출동영상", "w-[14%]", (row) => row.visible_video_count.toLocaleString()),
      column("video_consented_at", "허용일", "w-[16%]", (row) => formatLocalDateTime(row.video_consented_at)),
      column("status", "병의원상태", "w-[12%]", (row) => (
        <StatusValueBadge label={row.status_label} color={hospitalStatusBadgeColor(row.status)} />
      )),
    ];
  }, [sort, onToggleSort]);

  return (
    <DataTable
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      tableClassName="w-full min-w-[900px] table-fixed"
      description={`총 ${!loading && !error && meta ? meta.total.toLocaleString() : "-"}개`}
      rightActions={<span className="text-theme-sm text-gray-500">{VIDEO_CONSENTS_PER_PAGE}개씩 보기</span>}
      loading={loading}
      refreshing={refreshing}
      error={error}
      loadingVariant="spinner"
      loadingLabel="영상 동의여부 목록 불러오는 중"
      meta={meta}
      onGoPage={onGoPage}
      hideFooterSummary
      emptyText="조건에 맞는 병의원이 없습니다."
    />
  );
}
