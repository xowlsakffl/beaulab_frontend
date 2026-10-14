"use client";
import { TalkPollBar as ReportedTalkPollBar } from "@/components/talk/detail/TalkPollBar";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, type DataTableMeta } from "@beaulab/ui-admin";

import { type MediaPreviewState } from "@/components/common/MediaPreviewModal";
import { VisibilityConfirmModal } from "@/components/common/VisibilityActionButtons";
import { useReportedOriginalVisibility } from "@/hooks/reported-content/useReportedOriginalVisibility";
import { resolveMediaUrl, type MediaAsset } from "@/lib/hospital/detail";
import type {
  ReportedContentDetailResponse,
  ReportedContentReportsBlock,
  ReportedContentTargetType,
} from "@/lib/reported-content/detail";
import {
  formatTalkAuthorName,
  formatTalkDetailCategory,
  formatTalkDetailDateTime,
  labelTalkVisibilityStatus,
  type TalkDetailResponse,
  type TalkMediaAsset,
  type TalkOperationHistory,
} from "@/lib/talk/detail";

import { DetailImageGallery, type DetailImageGalleryItem } from "../../common/DetailImageGallery";
import { ReportedContentDetailLayout } from "./ReportedContentDetailLayout";
import { DetailField, EmptyDetailState, ReportedOriginalVisibilityButtons } from "./ReportedDetailShared";

type ReportedTalkDetailViewProps = {
  detail: TalkDetailResponse;
  histories: TalkOperationHistory[];
  historiesMeta: DataTableMeta | null;
  refreshing: boolean;
  targetType: ReportedContentTargetType;
  targetId: number;
  reportedDetail: ReportedContentDetailResponse | null;
  reportedReports: ReportedContentReportsBlock | null;
  actionError: string | null;
  onActionError: (message: string | null) => void;
  onSaved: () => Promise<void>;
  onReportedStatusUpdated: () => void;
  onHistoryPageChange: (page: number) => void;
  canUpdateReportedStatus: boolean;
  canUpdateOriginalStatus: boolean;
};

export function ReportedTalkDetailView({
  detail,
  histories,
  historiesMeta,
  refreshing,
  targetType,
  targetId,
  reportedDetail,
  reportedReports,
  actionError,
  onActionError,
  onSaved,
  onReportedStatusUpdated,
  onHistoryPageChange,
  canUpdateReportedStatus,
  canUpdateOriginalStatus,
}: ReportedTalkDetailViewProps) {
  const [previewMedia, setPreviewMedia] = React.useState<MediaPreviewState | null>(null);
  const originalVisibility = useReportedOriginalVisibility({
    onSaved,
    onError: onActionError,
  });
  const pendingVisibilityMessage = originalVisibility.pendingChange
    ? `해당 토크를 ${originalVisibility.pendingVisibilityLabel} 하시겠습니까?`
    : "";
  const pendingVisibilityUpdating = Boolean(originalVisibility.pendingChange) && originalVisibility.updating;

  return (
    <ReportedContentDetailLayout
      actionError={actionError}
      leftContent={
        <>
          <ReportedTalkMemberSummaryCard detail={detail} />
          <ReportedTalkContentCard
            detail={detail}
            visibilityUpdating={originalVisibility.updating}
            canUpdateStatus={canUpdateOriginalStatus}
            onChangeVisibility={(status) => originalVisibility.requestChange("talk", detail.id, status)}
            onPreviewMedia={setPreviewMedia}
          />
        </>
      }
      histories={histories}
      historiesMeta={historiesMeta}
      historiesRefreshing={refreshing}
      formatHistoryDate={(history) => formatTalkDetailDateTime(history.created_at)}
      onHistoryPageChange={onHistoryPageChange}
      targetType={targetType}
      targetId={targetId}
      reportedDetail={reportedDetail}
      reportedReports={reportedReports}
      onReportedStatusUpdated={onReportedStatusUpdated}
      canUpdateReportedStatus={canUpdateReportedStatus}
      previewMedia={previewMedia}
      onPreviewMediaChange={setPreviewMedia}
      onPreviewMediaClose={() => setPreviewMedia(null)}
      modals={
        canUpdateOriginalStatus ? (
          <VisibilityConfirmModal
            isOpen={Boolean(originalVisibility.pendingChange)}
            status={originalVisibility.pendingChange?.status}
            message={pendingVisibilityMessage}
            error={originalVisibility.modalError}
            hiddenReasonValue={originalVisibility.pendingChange?.hiddenReason ?? ""}
            updating={pendingVisibilityUpdating}
            reasonInputId="reported-talk-detail-hidden-reason"
            onHiddenReasonChange={originalVisibility.updateHiddenReason}
            onClose={originalVisibility.closeModal}
            onConfirm={() => void originalVisibility.confirmChange()}
          />
        ) : null
      }
    />
  );
}

function ReportedTalkMemberSummaryCard({ detail }: { detail: TalkDetailResponse }) {
  return (
    <Card as="section">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <CardTitle>회원정보</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <DetailField label="작성자" value={formatTalkAuthorName(detail.author)} />
        <DetailField label="작성일" value={formatTalkDetailDateTime(detail.created_at)} />
        <DetailField label="작성 IP" value={detail.author_ip || "-"} className="md:col-span-2" />
      </CardContent>
    </Card>
  );
}

function ReportedTalkContentCard({
  detail,
  visibilityUpdating,
  canUpdateStatus,
  onChangeVisibility,
  onPreviewMedia,
}: {
  detail: TalkDetailResponse;
  visibilityUpdating: boolean;
  canUpdateStatus: boolean;
  onChangeVisibility: (status: "ACTIVE" | "INACTIVE") => void;
  onPreviewMedia: (preview: MediaPreviewState) => void;
}) {
  const pollOptions = detail.poll?.options ?? [];
  const totalPollVotes = pollOptions.reduce((sum, option) => sum + Number(option.vote_count ?? 0), 0);

  return (
    <Card as="section">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <CardTitle>토크</CardTitle>
          </div>
          <ReportedOriginalVisibilityButtons
            status={detail.status}
            disabled={visibilityUpdating}
            canUpdate={canUpdateStatus}
            onChange={onChangeVisibility}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid gap-4">
          <DetailField label="토크유형" value={formatTalkDetailCategory(detail.category)} />
          <DetailField label="토크제목" value={detail.title?.trim() || "-"} />
          <DetailField label="노출상태" value={labelTalkVisibilityStatus(detail.status)} />
        </div>

        <section className="space-y-2">
          <p className="text-xs font-semibold text-gray-500">내용</p>
          <div className="min-h-36 rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm leading-7 break-words whitespace-pre-wrap text-gray-800">
            {detail.content?.trim() || "-"}
          </div>
        </section>

        <ReportedTalkImageGrid images={detail.images ?? []} onPreviewMedia={onPreviewMedia} />

        <section className="space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-gray-500">투표</p>
            {detail.poll?.allow_multiple ? (
              <span className="inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-600">
                중복가능
              </span>
            ) : null}
          </div>
          {detail.poll ? (
            <div className="space-y-3">
              {pollOptions.map((option) => (
                <ReportedTalkPollBar key={option.id} option={option} totalVotes={totalPollVotes} />
              ))}
            </div>
          ) : (
            <p className="text-sm font-semibold text-gray-800">등록된 투표가 없습니다.</p>
          )}
        </section>
      </CardContent>
    </Card>
  );
}

function ReportedTalkImageGrid({
  images,
  onPreviewMedia,
}: {
  images: TalkMediaAsset[];
  onPreviewMedia: (preview: MediaPreviewState) => void;
}) {
  const items: DetailImageGalleryItem[] = images.map((image, index) => ({
    id: image.id ?? `reported-talk-image-${index}`,
    url: resolveMediaUrl(image as MediaAsset),
    title: `이미지 ${index + 1}`,
    badge: `이미지 ${index + 1}`,
  }));

  return (
    <DetailImageGallery
      title="이미지"
      items={items}
      layout="grid"
      empty={<EmptyDetailState>등록된 이미지가 없습니다.</EmptyDetailState>}
      onPreview={onPreviewMedia}
    />
  );
}
