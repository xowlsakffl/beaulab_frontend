"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useAdminNotes } from "@/hooks/common/useAdminNotes";
import { useOperationHistories } from "@/hooks/common/useOperationHistories";
import { useUnreadNotificationCount } from "@/hooks/notification/useUnreadNotificationRows";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import { isApiSuccess } from "@beaulab/types";

import { AdminNoteCreateModal } from "@/components/common/AdminNoteCreateModal";
import { AdminNotesCard } from "@/components/common/AdminNotesCard";
import { AllowStatusConfirmModal } from "@/components/common/AllowStatusControls";
import { Can } from "@/components/common/guard";
import { LoadErrorState } from "@/components/common/LoadErrorState";
import { MediaPreviewModal, type MediaPreviewState } from "@/components/common/MediaPreviewModal";
import {
  AdReceptionCard,
  AllowStatusCard,
  BusinessAccountCard,
  formatHospitalDetailDateTime,
  HospitalImagesCard,
  HospitalInfoCard,
  HospitalLogoCard,
  hospitalDetailCardClassName,
  OperationHistoryCard,
  OperationInfoCard,
  PointCard,
  VerifiedAccountContactCard,
  type HospitalOperationHistoryItem,
} from "@/components/hospital/detail/HospitalDetailSections";
import { api } from "@/lib/common/api";
import { ADMIN_NOTE_WRITE_PERMISSION } from "@/lib/common/admin-note-permissions";
import { getSession } from "@/lib/common/auth/session";
import { usePageHeaderExtra } from "@/lib/common/routing/page-header-extra";
import { type HospitalDetailResponse, type HospitalStatusChangeRequestAsset } from "@/lib/hospital/detail";
import { HOSPITAL_PERMISSIONS, HOSPITAL_STATUS_PERMISSIONS } from "@/lib/hospital/permissions";
import { HOSPITAL_WALLET_PERMISSIONS } from "@/lib/hospital-wallet/permissions";
import { labelApprovalStatus, labelReviewStatus } from "@/lib/hospital/list";
import { Button, SpinnerBlock, useGlobalAlert } from "@beaulab/ui-admin";

const HOSPITAL_ADMIN_NOTE_TARGET = "hospital";
const HospitalProfileChangesModal = dynamic(
  () =>
    import("@/components/hospital/detail/HospitalProfileChangesModal").then(
      (module) => module.HospitalProfileChangesModal,
    ),
  { ssr: false },
);

type AdminNoteItem = {
  id: number;
  note?: string | null;
  creator_name?: string | null;
  created_at?: string | null;
};

type HospitalStatusChangeRequestCreateResponse = {
  request: HospitalStatusChangeRequestAsset;
  message: string;
};

export default function HospitalDetailPageClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showAlert } = useGlobalAlert();
  const sessionAuth = getSession()?.auth;
  const canViewWallet = hasPermission(sessionAuth, HOSPITAL_WALLET_PERMISSIONS.show);
  const canWriteAdminNote = hasPermission(sessionAuth, ADMIN_NOTE_WRITE_PERMISSION);
  const canUpdateHospitalStatus = hasPermission(sessionAuth, HOSPITAL_STATUS_PERMISSIONS.update);
  const canRequestHospitalStatus = hasPermission(sessionAuth, HOSPITAL_STATUS_PERMISSIONS.requestCreate);
  const statusActionMode = canUpdateHospitalStatus ? "DIRECT" : canRequestHospitalStatus ? "REQUEST" : null;

  const rawHospitalId = Array.isArray(params.id) ? params.id[0] : params.id;
  const hospitalId = Number(rawHospitalId);
  const unreadProfileRequests = useUnreadNotificationCount({
    target_type: "hospital_profile_requests",
    target_id: hospitalId,
  });
  const [initialProfileChangeId, setInitialProfileChangeId] = React.useState<number | null>(null);

  const [detail, setDetail] = React.useState<HospitalDetailResponse | null>(null);
  const [profileChangesOpen, setProfileChangesOpen] = React.useState(searchParams.get("profileChanges") === "1");
  React.useEffect(() => {
    if (searchParams.get("profileChanges") === "1") {
      const id = Number(searchParams.get("profileChangeId"));
      setInitialProfileChangeId(Number.isSafeInteger(id) && id > 0 ? id : null);
      setProfileChangesOpen(true);
    }
  }, [searchParams]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [previewMedia, setPreviewMedia] = React.useState<MediaPreviewState | null>(null);
  const [isSuspendModalOpen, setIsSuspendModalOpen] = React.useState(false);
  const [isActivateModalOpen, setIsActivateModalOpen] = React.useState(false);
  const [suspendReason, setSuspendReason] = React.useState("");
  const [hospitalStatusError, setHospitalStatusError] = React.useState<string | null>(null);
  const [updatingHospitalStatus, setUpdatingHospitalStatus] = React.useState(false);
  const [updatingAllowStatus, setUpdatingAllowStatus] = React.useState(false);
  const [allowStatusError, setAllowStatusError] = React.useState<string | null>(null);
  const {
    notes,
    meta: notesMeta,
    page: notesPage,
    setPage: setNotesPage,
    loading: notesLoading,
    error: notesError,
    refresh: fetchNotes,
  } = useAdminNotes<AdminNoteItem>(HOSPITAL_ADMIN_NOTE_TARGET, hospitalId);
  const [isNoteModalOpen, setIsNoteModalOpen] = React.useState(false);
  const [noteInput, setNoteInput] = React.useState("");
  const [savingNote, setSavingNote] = React.useState(false);
  const {
    histories,
    meta: historyMeta,
    loading: historiesLoading,
    error: historiesError,
    setPage: setHistoryPage,
    refresh: fetchHistories,
  } = useOperationHistories<HospitalOperationHistoryItem>(
    Number.isSafeInteger(hospitalId) && hospitalId > 0 ? `/hospitals/${hospitalId}/operation-histories` : null,
  );
  const [pendingAllowStatusChange, setPendingAllowStatusChange] = React.useState<{
    allowStatus: string;
    reason: string;
  } | null>(null);

  const editPath = React.useMemo(() => {
    const rawReturnTo = searchParams.get("returnTo");
    if (!Number.isFinite(hospitalId) || hospitalId <= 0) {
      return "/hospital-manage/hospitals";
    }

    return rawReturnTo
      ? `/hospital-manage/hospitals/${hospitalId}/edit?returnTo=${encodeURIComponent(rawReturnTo)}`
      : `/hospital-manage/hospitals/${hospitalId}/edit`;
  }, [hospitalId, searchParams]);

  const headerAction = React.useMemo(() => {
    if (!Number.isFinite(hospitalId) || hospitalId <= 0) {
      return null;
    }

    return (
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="relative"
          onClick={() => {
            setInitialProfileChangeId(null);
            setProfileChangesOpen(true);
          }}
        >
          변경 요청 목록
          {unreadProfileRequests > 0 && (
            <span
              className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-brand-500 text-white ring-2 ring-white"
              title={`미확인 변경 요청 ${unreadProfileRequests}건`}
            >
              <span className="text-[10px] font-bold" aria-hidden="true">
                N
              </span>
              <span className="sr-only">미확인 변경 요청 {unreadProfileRequests}건</span>
            </span>
          )}
        </Button>
        <Can permission={HOSPITAL_PERMISSIONS.update}>
          <Button type="button" variant="brand" size="sm" onClick={() => router.push(editPath)}>
            수정하기
          </Button>
        </Can>
      </div>
    );
  }, [editPath, hospitalId, router, unreadProfileRequests]);

  const openNewEventDBs = React.useCallback(() => {
    if (!Number.isFinite(hospitalId) || hospitalId <= 0) return;

    router.push(`/customer-db-manage/events?hospital_id=${hospitalId}&statuses=NEW`);
  }, [hospitalId, router]);

  const fetchHospital = React.useCallback(
    async (background = false) => {
      if (!Number.isFinite(hospitalId) || hospitalId <= 0) {
        setLoadError("올바르지 않은 병의원 경로입니다.");
        setIsLoading(false);
        return;
      }

      if (!background) setIsLoading(true);
      setLoadError(null);

      try {
        const response = await api.get<HospitalDetailResponse>(`/hospitals/${hospitalId}`, {
          include: [
            "business_registration",
            "categories",
            "features",
            "account_hospital",
            canViewWallet ? "wallet" : null,
          ]
            .filter(Boolean)
            .join(","),
        });

        if (!isApiSuccess(response)) {
          setLoadError(response.error.message || "병의원 정보를 불러오지 못했습니다.");
          return;
        }

        setDetail(response.data);
      } catch {
        setLoadError("병의원 정보를 불러오는 중 오류가 발생했습니다.");
      } finally {
        setIsLoading(false);
      }
    },
    [canViewWallet, hospitalId],
  );

  React.useEffect(() => {
    void fetchHospital();
  }, [fetchHospital]);

  React.useEffect(() => {
    void fetchNotes();
  }, [fetchNotes]);

  const openSuspendModal = React.useCallback(() => {
    setHospitalStatusError(null);
    setSuspendReason("");
    setIsSuspendModalOpen(true);
  }, []);

  const openActivateModal = React.useCallback(() => {
    setHospitalStatusError(null);
    setSuspendReason("");
    setIsActivateModalOpen(true);
  }, []);

  const closeSuspendModal = React.useCallback(() => {
    if (updatingHospitalStatus) return;

    setIsSuspendModalOpen(false);
    setHospitalStatusError(null);
    setSuspendReason("");
  }, [updatingHospitalStatus]);

  const closeActivateModal = React.useCallback(() => {
    if (updatingHospitalStatus) return;

    setIsActivateModalOpen(false);
    setHospitalStatusError(null);
    setSuspendReason("");
  }, [updatingHospitalStatus]);

  const submitSuspend = React.useCallback(async () => {
    if (!Number.isFinite(hospitalId) || hospitalId <= 0) return;

    const reason = suspendReason.trim();
    if (!reason) {
      setHospitalStatusError(
        canUpdateHospitalStatus ? "운영중지 사유를 입력해주세요." : "운영중지 요청사유를 입력해주세요.",
      );
      return;
    }

    setUpdatingHospitalStatus(true);
    setHospitalStatusError(null);

    try {
      if (!canUpdateHospitalStatus) {
        const response = await api.post<HospitalStatusChangeRequestCreateResponse>(
          `/hospitals/${hospitalId}/status-change-requests`,
          {
            target_status: "SUSPENDED",
            reason,
          },
        );

        if (!isApiSuccess(response)) {
          setHospitalStatusError(response.error.message || "운영중지 신청에 실패했습니다.");
          return;
        }

        setDetail((current) =>
          current
            ? {
                ...current,
                pending_status_change_request: response.data.request,
              }
            : current,
        );
        setIsSuspendModalOpen(false);
        setSuspendReason("");
        showAlert({
          variant: "success",
          title: "운영중지 신청 완료",
          message: response.data.message || "운영중지 신청이 접수되었습니다.",
        });
        await fetchHistories();
        return;
      }

      const response = await api.patch<HospitalDetailResponse>(`/hospitals/${hospitalId}/status`, {
        status: "SUSPENDED",
        ...(reason ? { reason } : {}),
      });

      if (!isApiSuccess(response)) {
        setHospitalStatusError(response.error.message || "운영중지 등록에 실패했습니다.");
        return;
      }

      setDetail((current) =>
        current
          ? {
              ...current,
              ...response.data,
              wallet: response.data.wallet ?? current.wallet,
              account_hospital: response.data.account_hospital ?? current.account_hospital,
            }
          : response.data,
      );
      setIsSuspendModalOpen(false);
      setSuspendReason("");
      await fetchHistories();
    } catch {
      setHospitalStatusError(
        canUpdateHospitalStatus ? "운영중지 등록 중 오류가 발생했습니다." : "운영중지 신청 중 오류가 발생했습니다.",
      );
    } finally {
      setUpdatingHospitalStatus(false);
    }
  }, [canUpdateHospitalStatus, hospitalId, fetchHistories, showAlert, suspendReason]);

  const submitActivate = React.useCallback(async () => {
    if (!Number.isFinite(hospitalId) || hospitalId <= 0) return;

    setUpdatingHospitalStatus(true);
    setHospitalStatusError(null);

    try {
      const response = await api.patch<HospitalDetailResponse>(`/hospitals/${hospitalId}/status`, {
        status: "ACTIVE",
      });

      if (!isApiSuccess(response)) {
        setHospitalStatusError(response.error.message || "정상노출 처리에 실패했습니다.");
        return;
      }

      setDetail((current) =>
        current
          ? {
              ...current,
              ...response.data,
              wallet: response.data.wallet ?? current.wallet,
              account_hospital: response.data.account_hospital ?? current.account_hospital,
            }
          : response.data,
      );
      setIsActivateModalOpen(false);
      await fetchHistories();
    } catch {
      setHospitalStatusError("정상노출 처리 중 오류가 발생했습니다.");
    } finally {
      setUpdatingHospitalStatus(false);
    }
  }, [hospitalId, fetchHistories]);

  const requestAllowStatusChange = React.useCallback(
    (allowStatus: string) => {
      if (!detail || updatingAllowStatus || detail.allow_status === allowStatus) return;

      setAllowStatusError(null);
      setPendingAllowStatusChange({ allowStatus, reason: "" });
    },
    [detail, updatingAllowStatus],
  );

  const closeAllowStatusModal = React.useCallback(() => {
    if (updatingAllowStatus) return;

    setPendingAllowStatusChange(null);
    setAllowStatusError(null);
  }, [updatingAllowStatus]);

  const updateAllowStatusReason = React.useCallback((reason: string) => {
    setPendingAllowStatusChange((prev) => (prev ? { ...prev, reason } : prev));
    setAllowStatusError(null);
  }, []);

  const confirmAllowStatusChange = React.useCallback(async () => {
    if (!detail || !pendingAllowStatusChange) return;

    const reason = pendingAllowStatusChange.reason.trim();
    if (pendingAllowStatusChange.allowStatus === "REJECTED" && !reason) {
      setAllowStatusError("반려 사유를 입력해주세요.");
      return;
    }

    setUpdatingAllowStatus(true);
    setAllowStatusError(null);

    try {
      const response = await api.patch<{ updated_count?: number; allow_status?: string; ids?: number[] }>(
        "/hospitals/allow-status",
        {
          ids: [detail.id],
          allow_status: pendingAllowStatusChange.allowStatus,
          ...(reason ? { reason } : {}),
        },
      );

      if (!isApiSuccess(response)) {
        setAllowStatusError(response.error.message || "검수상태 변경에 실패했습니다.");
        return;
      }

      setDetail((prev) => (prev ? { ...prev, allow_status: pendingAllowStatusChange.allowStatus } : prev));
      setPendingAllowStatusChange(null);
      await fetchHistories();
    } catch {
      setAllowStatusError("검수상태 변경 중 오류가 발생했습니다.");
    } finally {
      setUpdatingAllowStatus(false);
    }
  }, [detail, pendingAllowStatusChange, fetchHistories]);

  const saveNote = React.useCallback(async () => {
    const note = noteInput.trim();
    if (!note || savingNote) return;

    setSavingNote(true);

    try {
      const response = await api.post<AdminNoteItem>("/notes", {
        target_type: HOSPITAL_ADMIN_NOTE_TARGET,
        target_id: hospitalId,
        note,
        is_internal: true,
      });

      if (!isApiSuccess(response)) {
        showAlert({
          variant: "error",
          title: "관리자 메모 저장 실패",
          message: response.error.message || "관리자 메모를 저장하지 못했습니다.",
        });
        return;
      }

      setNoteInput("");
      setIsNoteModalOpen(false);
      await fetchNotes();
    } finally {
      setSavingNote(false);
    }
  }, [fetchNotes, hospitalId, noteInput, savingNote, showAlert]);

  usePageHeaderExtra(headerAction);

  if (isLoading) {
    return <SpinnerBlock className="min-h-[60vh]" spinnerClassName="size-10" label="병의원 정보를 불러오는 중" />;
  }

  if (loadError || !detail) {
    return (
      <LoadErrorState
        title="병의원 정보를 불러오지 못했습니다."
        message={loadError ?? "병의원 정보를 찾을 수 없습니다."}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      {profileChangesOpen && (
        <HospitalProfileChangesModal
          key={`${hospitalId}:${initialProfileChangeId ?? "list"}`}
          initialRequestId={initialProfileChangeId}
          hospitalId={hospitalId}
          hospitalName={detail.name}
          canProcess={canUpdateHospitalStatus}
          onClose={() => setProfileChangesOpen(false)}
          onChanged={() => {
            void fetchHospital(true);
            void fetchHistories();
          }}
        />
      )}
      <section className="grid min-w-0 grid-cols-1 items-stretch gap-4 xl:grid-cols-[20rem_minmax(0,1fr)_19rem]">
        <HospitalLogoCard
          logo={detail.logo ?? null}
          hospitalName={detail.name}
          className="xl:col-start-1 xl:row-start-1 xl:self-start"
          onPreview={setPreviewMedia}
        />

        <HospitalInfoCard
          detail={detail}
          className="xl:col-start-2 xl:row-start-1"
          onOpenSuspendModal={openSuspendModal}
          onOpenActivateModal={openActivateModal}
          statusUpdating={updatingHospitalStatus}
          statusActionMode={statusActionMode}
          onPreview={setPreviewMedia}
        />

        <BusinessAccountCard detail={detail} className="xl:col-start-2 xl:row-start-2" />

        <VerifiedAccountContactCard detail={detail} className="h-full xl:col-start-2 xl:row-start-3" />

        <div className="flex min-w-0 flex-col gap-4 xl:col-start-3 xl:row-span-2 xl:row-start-1 xl:h-full">
          <PointCard detail={detail} onOpenNewEventDBs={openNewEventDBs} />
          <AdReceptionCard detail={detail} className="xl:flex-1" />
        </div>

        <AllowStatusCard
          detail={detail}
          canUpdate={canUpdateHospitalStatus}
          updating={updatingAllowStatus}
          error={allowStatusError}
          onChange={requestAllowStatusChange}
          className="h-full xl:col-start-3 xl:row-start-3"
        />
      </section>

      <HospitalImagesCard detail={detail} onPreview={setPreviewMedia} />
      <OperationInfoCard detail={detail} />
      <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
        <OperationHistoryCard
          histories={histories}
          meta={historyMeta}
          loading={historiesLoading}
          error={historiesError}
          onPageChange={setHistoryPage}
        />
        <AdminNotesCard
          notes={notes}
          meta={notesMeta}
          page={notesPage}
          onPageChange={setNotesPage}
          loading={notesLoading}
          error={notesError}
          onRetry={() => void fetchNotes()}
          onAdd={canWriteAdminNote ? () => setIsNoteModalOpen(true) : undefined}
          formatDateTime={formatHospitalDetailDateTime}
          className={hospitalDetailCardClassName}
        />
      </section>
      <MediaPreviewModal preview={previewMedia} onChange={setPreviewMedia} onClose={() => setPreviewMedia(null)} />
      {canUpdateHospitalStatus ? (
        <AllowStatusConfirmModal
          pending={pendingAllowStatusChange}
          subjectLabel="해당 병의원을"
          messageAction="상태로 변경"
          labelStatus={labelReviewStatus}
          updating={updatingAllowStatus}
          error={allowStatusError}
          reasonInputId="hospital-rejected-reason"
          processingText="변경 중"
          onReasonChange={updateAllowStatusReason}
          onClose={closeAllowStatusModal}
          onConfirm={() => void confirmAllowStatusChange()}
        />
      ) : null}
      {canWriteAdminNote ? (
        <AdminNoteCreateModal
          isOpen={isNoteModalOpen}
          value={noteInput}
          saving={savingNote}
          onChange={setNoteInput}
          onClose={() => {
            if (savingNote) return;
            setIsNoteModalOpen(false);
          }}
          onSave={saveNote}
        />
      ) : null}
      <AllowStatusConfirmModal
        pending={isSuspendModalOpen ? { allowStatus: "SUSPENDED", reason: suspendReason } : null}
        title={canUpdateHospitalStatus ? "운영중지 처리" : "운영중지 신청"}
        subjectLabel="해당 병의원을"
        messageAction={canUpdateHospitalStatus ? "등록" : "신청"}
        labelStatus={labelApprovalStatus}
        updating={updatingHospitalStatus}
        error={hospitalStatusError}
        rejectStatus="SUSPENDED"
        reasonInputId="hospital-suspend-reason"
        reasonLabel={canUpdateHospitalStatus ? "운영중지 사유" : "운영중지 요청사유"}
        reasonPlaceholder={
          canUpdateHospitalStatus ? "운영중지 사유를 입력해주세요." : "운영중지 요청사유를 입력해주세요."
        }
        processingText={canUpdateHospitalStatus ? "등록 중" : "신청 중"}
        confirmText={canUpdateHospitalStatus ? "등록" : "신청"}
        onReasonChange={setSuspendReason}
        onClose={closeSuspendModal}
        onConfirm={() => void submitSuspend()}
      />
      <AllowStatusConfirmModal
        pending={isActivateModalOpen ? { allowStatus: "ACTIVE", reason: "" } : null}
        title="정상노출 처리"
        subjectLabel="해당 병의원을"
        messageAction="처리"
        labelStatus={(status) => (status === "ACTIVE" ? "정상노출" : labelApprovalStatus(status))}
        updating={updatingHospitalStatus}
        error={hospitalStatusError}
        rejectStatus="SUSPENDED"
        reasonInputId="hospital-activate-reason"
        processingText="처리 중"
        confirmText="확인"
        onReasonChange={() => undefined}
        onClose={closeActivateModal}
        onConfirm={() => void submitActivate()}
      />
    </div>
  );
}
