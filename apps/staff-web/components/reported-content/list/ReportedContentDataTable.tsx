"use client";

import React from "react";
import { useUnreadNotificationRows } from "@/hooks/notification/useUnreadNotificationRows";
import {
  DataTable,
  DataTableSortHeader,
  type DataTableColumn,
  type DataTableMeta,
  StatusValueBadge,
  CategoryBadgeList,
} from "@beaulab/ui-admin";

import {
  resolveReportedReviewImageUrl,
  type ReportedContentKind,
  type ReportedContentRow,
  type ReportedContentSortField,
  type ReportedContentSortState,
} from "@/lib/reported-content/list";
import {
  reportStatusBadgeColor,
  reportStatusBadgeLabel,
  reportWarningBadgeColor,
  reportWarningBadgeLabel,
} from "@/lib/common/report-status";
import { ownerVisibilityStatusColor } from "@/lib/common/status-labels";
import { EmptyImagePlaceholder } from "@/components/common/EmptyImagePlaceholder";

type ReportedContentDataTableProps = {
  kind: ReportedContentKind;
  rows: ReportedContentRow[];
  meta: DataTableMeta | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  sortState: ReportedContentSortState;
  onToggleSort: (field: ReportedContentSortField) => void;
  onGoPage: (page: number) => void;
  onOpenDetail?: (row: ReportedContentRow) => void;
  onOpenReports?: (row: ReportedContentRow) => void;
  onOpenProcess?: (row: ReportedContentRow) => void;
};

function loadingLabelForKind(kind: ReportedContentKind) {
  if (kind === "chat") return "신고 채팅 목록 불러오는 중";
  if (kind === "review-comment" || kind === "talk-comment") return "신고 댓글 목록 불러오는 중";

  return "신고게시물 목록 불러오는 중";
}

function SortHeader({
  field,
  label,
  sortState,
  onToggleSort,
}: {
  field: ReportedContentSortField;
  label: string;
  sortState: ReportedContentSortState;
  onToggleSort: (field: ReportedContentSortField) => void;
}) {
  return (
    <DataTableSortHeader
      label={label}
      active={sortState.enabled && sortState.field === field}
      direction={sortState.direction}
      onClick={() => onToggleSort(field)}
      className={"inline-flex min-w-0 items-center gap-1 px-0 text-xs leading-tight whitespace-normal"}
      labelClassName="min-w-0 break-keep"
      iconClassName="shrink-0 text-xs text-gray-400"
    />
  );
}

function renderImagePreview(row: ReportedContentRow) {
  const imageUrl = resolveReportedReviewImageUrl(row.image);

  if (!imageUrl) {
    return <EmptyImagePlaceholder compact className="mx-auto size-16" />;
  }

  return (
    <div className="relative mx-auto size-16 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
      {/* eslint-disable-next-line @next/next/no-img-element -- image URL is provided by backend storage configuration */}
      <img
        src={imageUrl}
        alt={`신고 후기 ${row.id} 이미지`}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
      {row.imageCount > 0 ? (
        <span className="absolute right-0 bottom-0 rounded-tl-md bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-white">
          {row.imageCount}+
        </span>
      ) : null}
    </div>
  );
}

function buildColumns({
  kind,
  sortState,
  onToggleSort,
  onOpenReports,
  onOpenProcess,
}: {
  kind: ReportedContentKind;
  sortState: ReportedContentSortState;
  onToggleSort: (field: ReportedContentSortField) => void;
  onOpenReports?: (row: ReportedContentRow) => void;
  onOpenProcess?: (row: ReportedContentRow) => void;
}): DataTableColumn<ReportedContentRow>[] {
  const headerBaseClass = "px-2 py-3 text-left font-semibold text-theme-xs text-gray-600 ";
  const cellBaseClass = "px-2 py-4 text-start align-middle text-sm ";
  const nowrapCellClass = `${cellBaseClass} whitespace-nowrap`;
  const renderReportReason = (row: ReportedContentRow) => {
    const content = (
      <span className="line-clamp-2 block break-words" title={row.reportReason}>
        {row.reportReason}
      </span>
    );

    if (!onOpenReports) return content;

    return (
      <button
        type="button"
        className="group block w-full text-left text-gray-800 transition hover:text-brand-500"
        onClick={(event) => {
          event.stopPropagation();
          onOpenReports(row);
        }}
      >
        <span className="block max-h-[42px] overflow-hidden leading-[21px] break-words" title={row.reportReason}>
          <span className="staff-data-link group-hover:text-brand-500">{row.reportReason}</span>
        </span>
      </button>
    );
  };
  const renderReportStatus = (row: ReportedContentRow) => {
    const badge = (
      <StatusValueBadge
        label={row.statusLabel || reportStatusBadgeLabel(row.status)}
        color={reportStatusBadgeColor(row.status)}
      />
    );

    if (!onOpenProcess) return badge;

    return (
      <button
        type="button"
        className="inline-flex cursor-pointer rounded-full p-0.5 ring-1 ring-transparent transition-[background-color,box-shadow,border-color] hover:bg-brand-500/10 hover:shadow-sm hover:shadow-brand-500/20 hover:ring-brand-500 focus-visible:bg-brand-500/10 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none"
        onClick={(event) => {
          event.stopPropagation();
          onOpenProcess(row);
        }}
      >
        {badge}
      </button>
    );
  };
  const warningColumn: DataTableColumn<ReportedContentRow> = {
    key: "warning",
    headerClassName: `${headerBaseClass} w-[70px]`,
    cellClassName: `${nowrapCellClass} w-[70px]`,
    header: "경고",
    render: (row) => {
      const warningStatus = row.hasWarning ? "WARNED" : row.hasIgnoredWarning ? "IGNORED" : row.warningStatus;

      return (
        <StatusValueBadge
          label={reportWarningBadgeLabel(warningStatus)}
          color={reportWarningBadgeColor(warningStatus)}
        />
      );
    },
  };
  const commonReportColumns: DataTableColumn<ReportedContentRow>[] = [
    {
      key: "reportReason",
      headerClassName: `${headerBaseClass} w-[120px]`,
      cellClassName: `${cellBaseClass} w-[120px]`,
      header: "신고사유",
      render: renderReportReason,
    },
    {
      key: "reportCount",
      headerClassName: `${headerBaseClass} w-[86px]`,
      cellClassName: `${nowrapCellClass} w-[86px]`,
      header: <SortHeader field="report_count" label="신고횟수" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.reportCount.toLocaleString(),
    },
    {
      key: "firstReportedAt",
      headerClassName: `${headerBaseClass} w-[132px]`,
      cellClassName: `${nowrapCellClass} w-[132px]`,
      header: (
        <SortHeader field="first_reported_at" label="최초신고일" sortState={sortState} onToggleSort={onToggleSort} />
      ),
      render: (row) => row.firstReportedAt,
    },
    {
      key: "visibility",
      headerClassName: `${headerBaseClass} w-[86px]`,
      cellClassName: `${nowrapCellClass} w-[86px]`,
      header: "공개여부",
      render: (row) => (
        <StatusValueBadge
          label={row.isVisible ? "노출" : "미노출"}
          color={ownerVisibilityStatusColor(row.isVisible ? "ACTIVE" : "INACTIVE")}
        />
      ),
    },
    {
      key: "reportStatus",
      headerClassName: `${headerBaseClass} w-[96px]`,
      cellClassName: `${nowrapCellClass} w-[96px]`,
      header: <SortHeader field="report_status" label="신고상태" sortState={sortState} onToggleSort={onToggleSort} />,
      render: renderReportStatus,
    },
    warningColumn,
  ];

  if (kind === "chat") {
    return [
      {
        key: "chatRoomId",
        headerClassName: `${headerBaseClass} w-[92px]`,
        cellClassName: `${nowrapCellClass} w-[92px]`,
        header: "채팅방ID",
        render: (row) => row.chatRoomId ?? "-",
      },
      {
        key: "lastMessageAt",
        headerClassName: `${headerBaseClass} w-[132px]`,
        cellClassName: `${nowrapCellClass} w-[132px]`,
        header: "대화일",
        render: (row) => row.createdAt,
      },
      {
        key: "nickname",
        headerClassName: `${headerBaseClass} w-[128px]`,
        cellClassName: `${cellBaseClass} w-[128px]`,
        header: "작성자",
        render: (row) => row.nickname,
      },
      {
        key: "content",
        headerClassName: `${headerBaseClass} min-w-[280px]`,
        cellClassName: `${cellBaseClass} min-w-[280px]`,
        header: "채팅내용",
        render: (row) => (
          <span className="line-clamp-2 block break-words" title={row.content}>
            {row.content}
          </span>
        ),
      },
      {
        key: "reporterNickname",
        headerClassName: `${headerBaseClass} w-[128px]`,
        cellClassName: `${cellBaseClass} w-[128px]`,
        header: "신고자",
        render: (row) => row.reporterNickname,
      },
      {
        key: "reportReason",
        headerClassName: `${headerBaseClass} w-[130px]`,
        cellClassName: `${cellBaseClass} w-[130px]`,
        header: "신고사유",
        render: renderReportReason,
      },
      {
        key: "firstReportedAt",
        headerClassName: `${headerBaseClass} w-[132px]`,
        cellClassName: `${nowrapCellClass} w-[132px]`,
        header: "신고일",
        render: (row) => row.firstReportedAt,
      },
      warningColumn,
    ];
  }

  if (kind === "talk") {
    return [
      {
        key: "id",
        headerClassName: `${headerBaseClass} w-[76px]`,
        cellClassName: `${nowrapCellClass} w-[76px]`,
        header: <SortHeader field="target_id" label="토크ID" sortState={sortState} onToggleSort={onToggleSort} />,
        render: (row) => row.id,
      },
      {
        key: "createdAt",
        headerClassName: `${headerBaseClass} w-[132px]`,
        cellClassName: `${nowrapCellClass} w-[132px]`,
        header: "작성일",
        render: (row) => row.createdAt,
      },
      {
        key: "category",
        headerClassName: `${headerBaseClass} w-[120px]`,
        cellClassName: `${cellBaseClass} w-[120px]`,
        header: "토크유형",
        render: (row) => row.categoryLabel,
      },
      {
        key: "nickname",
        headerClassName: `${headerBaseClass} w-[116px]`,
        cellClassName: `${cellBaseClass} w-[116px]`,
        header: "닉네임",
        render: (row) => row.nickname,
      },
      {
        key: "title",
        headerClassName: `${headerBaseClass} min-w-[260px]`,
        cellClassName: `${cellBaseClass} min-w-[260px]`,
        header: "제목",
        render: (row) => (
          <span className="line-clamp-2 block font-medium break-words text-gray-800" title={row.title}>
            {row.title}
          </span>
        ),
      },
      ...commonReportColumns,
    ];
  }

  if (kind === "talk-comment") {
    return [
      {
        key: "id",
        headerClassName: `${headerBaseClass} w-[80px]`,
        cellClassName: `${nowrapCellClass} w-[80px]`,
        header: <SortHeader field="target_id" label="댓글ID" sortState={sortState} onToggleSort={onToggleSort} />,
        render: (row) => row.id,
      },
      {
        key: "createdAt",
        headerClassName: `${headerBaseClass} w-[132px]`,
        cellClassName: `${nowrapCellClass} w-[132px]`,
        header: "댓글 작성일",
        render: (row) => row.createdAt,
      },
      {
        key: "category",
        headerClassName: `${headerBaseClass} w-[120px]`,
        cellClassName: `${cellBaseClass} w-[120px]`,
        header: "토크유형",
        render: (row) => row.categoryLabel,
      },
      {
        key: "nickname",
        headerClassName: `${headerBaseClass} w-[116px]`,
        cellClassName: `${cellBaseClass} w-[116px]`,
        header: "댓글 닉네임",
        render: (row) => row.nickname,
      },
      {
        key: "content",
        headerClassName: `${headerBaseClass} min-w-[220px]`,
        cellClassName: `${cellBaseClass} min-w-[220px]`,
        header: "댓글 내용",
        render: (row) => (
          <span className="line-clamp-2 block break-words" title={row.content}>
            {row.content}
          </span>
        ),
      },
      {
        key: "parentTitle",
        headerClassName: `${headerBaseClass} min-w-[180px]`,
        cellClassName: `${cellBaseClass} min-w-[180px]`,
        header: "토크 제목",
        render: (row) => (
          <span className="line-clamp-2 block font-medium break-words text-gray-800" title={row.parentTitle}>
            {row.parentTitle}
          </span>
        ),
      },
      ...commonReportColumns,
    ];
  }

  if (kind === "evaluation") {
    return [
      {
        key: "id",
        headerClassName: `${headerBaseClass} w-[76px]`,
        cellClassName: `${nowrapCellClass} w-[76px]`,
        header: <SortHeader field="target_id" label="평가ID" sortState={sortState} onToggleSort={onToggleSort} />,
        render: (row) => row.id,
      },
      {
        key: "createdAt",
        headerClassName: `${headerBaseClass} w-[132px]`,
        cellClassName: `${nowrapCellClass} w-[132px]`,
        header: "작성일",
        render: (row) => row.createdAt,
      },
      {
        key: "category",
        headerClassName: `${headerBaseClass} w-[112px]`,
        cellClassName: `${cellBaseClass} w-[112px]`,
        header: "후기유형",
        render: (row) => row.categoryLabel,
      },
      {
        key: "hospital",
        headerClassName: headerBaseClass,
        cellClassName: cellBaseClass,
        header: "병의원명",
        render: (row) => row.hospitalName,
      },
      {
        key: "nickname",
        headerClassName: `${headerBaseClass} w-[116px]`,
        cellClassName: `${cellBaseClass} w-[116px]`,
        header: "닉네임",
        render: (row) => row.nickname,
      },
      {
        key: "phone",
        headerClassName: `${headerBaseClass} w-[132px]`,
        cellClassName: `${nowrapCellClass} w-[132px]`,
        header: "전화번호",
        render: (row) => row.phone,
      },
      ...commonReportColumns,
    ];
  }

  if (kind === "review-comment") {
    return [
      {
        key: "id",
        headerClassName: `${headerBaseClass} w-[80px]`,
        cellClassName: `${nowrapCellClass} w-[80px]`,
        header: <SortHeader field="target_id" label="댓글ID" sortState={sortState} onToggleSort={onToggleSort} />,
        render: (row) => row.id,
      },
      {
        key: "createdAt",
        headerClassName: `${headerBaseClass} w-[132px]`,
        cellClassName: `${nowrapCellClass} w-[132px]`,
        header: "댓글 작성일",
        render: (row) => row.createdAt,
      },
      {
        key: "category",
        headerClassName: `${headerBaseClass} w-[280px]`,
        cellClassName: `${cellBaseClass} w-[280px]`,
        header: "카테고리",
        render: (row) => <CategoryBadgeList values={[row.categoryLabel]} title={row.categoryLabel} wrapLabels />,
      },
      {
        key: "nickname",
        headerClassName: `${headerBaseClass} w-[116px]`,
        cellClassName: `${cellBaseClass} w-[116px]`,
        header: "댓글작성자",
        render: (row) => row.nickname,
      },
      {
        key: "content",
        headerClassName: `${headerBaseClass} min-w-[220px]`,
        cellClassName: `${cellBaseClass} min-w-[220px]`,
        header: "댓글내용",
        render: (row) => (
          <span className="line-clamp-2 block break-words" title={row.content}>
            {row.content}
          </span>
        ),
      },
      {
        key: "image",
        headerClassName: `${headerBaseClass} w-[112px] whitespace-nowrap`,
        cellClassName: `${cellBaseClass} w-[112px]`,
        header: "게시글 이미지",
        render: renderImagePreview,
      },
      ...commonReportColumns,
    ];
  }

  return [
    {
      key: "id",
      headerClassName: `${headerBaseClass} w-[76px]`,
      cellClassName: `${nowrapCellClass} w-[76px]`,
      header: <SortHeader field="target_id" label="후기ID" sortState={sortState} onToggleSort={onToggleSort} />,
      render: (row) => row.id,
    },
    {
      key: "createdAt",
      headerClassName: `${headerBaseClass} w-[132px]`,
      cellClassName: `${nowrapCellClass} w-[132px]`,
      header: "작성일",
      render: (row) => row.createdAt,
    },
    {
      key: "category",
      headerClassName: `${headerBaseClass} w-[280px]`,
      cellClassName: `${cellBaseClass} w-[280px]`,
      header: "카테고리",
      render: (row) => <CategoryBadgeList values={[row.categoryLabel]} title={row.categoryLabel} wrapLabels />,
    },
    {
      key: "image",
      headerClassName: `${headerBaseClass} w-[81px]`,
      cellClassName: `${cellBaseClass} w-[81px]`,
      header: "이미지",
      render: renderImagePreview,
    },
    {
      key: "nickname",
      headerClassName: `${headerBaseClass} w-[128px]`,
      cellClassName: `${cellBaseClass} w-[128px]`,
      header: "닉네임",
      render: (row) => row.nickname,
    },
    {
      key: "hospital",
      headerClassName: headerBaseClass,
      cellClassName: cellBaseClass,
      header: "병의원명",
      render: (row) => row.hospitalName,
    },
    ...commonReportColumns,
  ];
}

export function ReportedContentDataTable({
  kind,
  rows,
  meta,
  loading,
  refreshing,
  error,
  sortState,
  onToggleSort,
  onGoPage,
  onOpenDetail,
  onOpenReports,
  onOpenProcess,
}: ReportedContentDataTableProps) {
  const unreadRowClass = useUnreadNotificationRows(rows, (row) => ({
    target_type: `report:${row.targetType}`,
    target_id: row.id,
  }));
  const columns = React.useMemo(
    () => buildColumns({ kind, sortState, onToggleSort, onOpenReports, onOpenProcess }),
    [kind, onOpenProcess, onOpenReports, onToggleSort, sortState],
  );

  return (
    <DataTable
      tableClassName="w-[max(100%,1560px)] table-fixed"
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      getRowClassName={unreadRowClass}
      loadingVariant="spinner"
      loadingLabel={loadingLabelForKind(kind)}
      loading={loading}
      refreshing={refreshing}
      error={error}
      emptyText="신고된 게시물이 없습니다."
      meta={meta}
      onGoPage={onGoPage}

      onRowClick={onOpenDetail}
    />
  );
}
