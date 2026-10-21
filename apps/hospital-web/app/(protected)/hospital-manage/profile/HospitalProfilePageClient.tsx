"use client";

import { useState } from "react";
import {
  ActionErrorBanner,
  Button,
  ReviewStatusIcon,
  ListBoard,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  SegmentedTabs,
  Spinner,
  SpinnerBlock,
} from "@beaulab/ui-admin";
import { ProfileSections } from "@/components/hospital-profile/ProfileSections";
import { ProfileChangeComparison } from "@/components/hospital-profile/ProfileChangeComparison";
import { HospitalStatusBadge } from "@/components/common/HospitalStatusBadge";
import { useHospitalProfile } from "@/hooks/hospital-profile/useHospitalProfile";
import { profileSections } from "@/lib/hospital-profile";
import { notificationDate } from "@/lib/notification";

export default function HospitalProfilePageClient() {
  const state = useHospitalProfile();
  const [requestOpen, setRequestOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const { profile, draft, media, section, editing, loading, saving, errors, error } = state;
  if (loading)
    return (
      <ListBoard className="w-full max-w-[1200px]">
        <SpinnerBlock className="min-h-[420px]" label="병의원 정보 불러오는 중" />
      </ListBoard>
    );
  if (!profile || !draft || !media)
    return (
      <ListBoard className="w-full max-w-[1200px]">
        <div className="flex min-h-[420px] flex-col items-center justify-center gap-4 p-6">
          <ActionErrorBanner message={error} />
          <Button type="button" size="filter" variant="outline" onClick={() => void state.load()}>
            다시 시도
          </Button>
        </div>
      </ListBoard>
    );
  const request = profile.change_request;
  const initialPending = ["PENDING", "REVIEWING"].includes(profile.allow_status);
  const pending = Boolean(request && ["PENDING", "REVIEWING"].includes(request.status));
  const locked = section === "information" && (initialPending || pending);
  const canCancel = profile.can_update && (request?.status === "PENDING" || profile.allow_status === "PENDING");
  const reviewStatus = initialPending || !request ? profile.allow_status : request.status;
  const rejected = reviewStatus === "REJECTED";
  const noticeTitle = rejected
    ? "정보 변경 요청이 반려되었습니다."
    : reviewStatus === "REVIEWING"
      ? "검수를 진행하고 있습니다"
      : "검수 요청이 접수되었습니다";
  const actionLabel =
    section === "operation" ? "저장" : profile.allow_status === "APPROVED" ? "변경 요청" : "검수 요청";
  const generalError = error || errors.revision || errors.request || errors.section;
  return (
    <>
      <ListBoard className="w-full max-w-[1200px] overflow-visible">
        <form
          data-profile-form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (state.prepareSave()) setSaveOpen(true);
          }}
        >
          <header className="flex h-18 items-center justify-between gap-4 border-b border-gray-200 px-6">
            <div className="flex min-w-0 items-center gap-3">
              <h2 className="text-sm font-semibold text-gray-900">{profile.name}</h2>
              <HospitalStatusBadge value={profile.allow_status} kind="review" />
            </div>
            {profile.can_update && (
              <div className="flex items-center gap-2">
                {editing ? (
                  <>
                    <Button
                      type="button"
                      size="filter"
                      variant="outline"
                      disabled={saving}
                      onClick={() => state.leave(state.cancel)}
                    >
                      취소
                    </Button>
                    <Button type="submit" size="filter" variant="brand" disabled={saving}>
                      {saving ? <Spinner className="size-4 text-white" label="처리 중" /> : actionLabel}
                    </Button>
                  </>
                ) : (
                  !locked && (
                    <Button type="button" size="filter" variant="brand" onClick={state.beginEdit}>
                      수정
                    </Button>
                  )
                )}
              </div>
            )}
          </header>
          <nav aria-label="병의원 프로필 메뉴" className="border-b border-gray-200 px-6">
            <SegmentedTabs
              variant="underline"
              className="w-60"
              activeTabClassName="border-brand-500 text-brand-500"
              value={section}
              onValueChange={state.changeSection}
              items={profileSections.map((item) => ({ value: item.key, label: item.label, disabled: saving }))}
            />
          </nav>
          {section === "information" &&
            (initialPending || pending || request?.status === "REJECTED" || profile.allow_status === "REJECTED") &&
            !editing && (
              <div
                className={`flex items-start gap-3 border-b border-gray-200 px-6 py-4 text-xs text-gray-600 ${rejected ? "bg-error-50/40" : "bg-gray-50/70"}`}
              >
                <ReviewStatusIcon status={reviewStatus} />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[13px] font-semibold text-gray-800">{noticeTitle}</span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    {initialPending || !request
                      ? "최초 검수"
                      : `병의원 정보 변경 · ${notificationDate(request.created_at)} 신청`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 self-center">
                  {request && (
                    <Button type="button" size="filter" variant="outline" onClick={() => setRequestOpen(true)}>
                      요청 상세
                    </Button>
                  )}
                  {canCancel && (
                    <Button type="button" size="filter" variant="outline" onClick={() => setCancelOpen(true)}>
                      요청 취소
                    </Button>
                  )}
                </div>
              </div>
            )}
          {generalError && (
            <div className="space-y-3 px-6 pt-5">
              <ActionErrorBanner message={generalError} />
              {errors.revision && (
                <Button
                  type="button"
                  size="filter"
                  variant="outline"
                  onClick={() => state.leave(() => void state.load())}
                >
                  최신 정보 불러오기
                </Button>
              )}
            </div>
          )}
          <fieldset disabled={saving} className="min-w-0 divide-y divide-gray-200">
            <ProfileSections key={`${section}-${editing}`} {...state} profile={profile} draft={draft} media={media} />
          </fieldset>
        </form>
      </ListBoard>
      <Modal
        isOpen={saveOpen}
        onClose={() => {
          if (!saving) setSaveOpen(false);
        }}
        className="max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>
              {section === "operation"
                ? "운영 정보를 수정할까요?"
                : profile.allow_status === "APPROVED"
                  ? "병의원 정보 변경을 요청할까요?"
                  : "병의원 검수를 요청할까요?"}
            </ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm leading-6 text-gray-600">
              {section === "operation"
                ? "수정한 운영 정보는 저장 즉시 반영됩니다."
                : profile.allow_status === "APPROVED"
                  ? "변경 내용은 검수 승인 후 반영됩니다. 처리 중에는 병의원 정보를 수정할 수 없습니다."
                  : "입력한 병의원 정보를 한 번에 검수 요청합니다. 처리 중에는 병의원 정보를 수정할 수 없습니다."}
            </p>
          </ModalBody>
          <ModalFooter>
            <Button type="button" size="filter" variant="outline" disabled={saving} onClick={() => setSaveOpen(false)}>
              취소
            </Button>
            <Button
              type="button"
              size="filter"
              variant="brand"
              disabled={saving}
              onClick={() =>
                void state.save().then(() => {
                  setSaveOpen(false);
                })
              }
            >
              {saving ? <Spinner className="size-4 text-white" label="처리 중" /> : actionLabel}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
      <Modal isOpen={requestOpen} onClose={() => setRequestOpen(false)} className="max-w-4xl">
        <ModalPanel className="flex max-h-[85dvh] min-h-0 flex-col overflow-hidden">
          <ModalHeader className="shrink-0">
            <ModalTitle>변경 요청 상세</ModalTitle>
          </ModalHeader>
          <ModalBody className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {request && <ProfileChangeComparison request={request} />}
          </ModalBody>
        </ModalPanel>
      </Modal>
      <Modal
        isOpen={cancelOpen}
        onClose={() => {
          if (!saving) setCancelOpen(false);
        }}
        className="max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>검수 요청을 취소할까요?</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm text-gray-600">요청을 취소한 후 다시 수정할 수 있습니다.</p>
            <ActionErrorBanner message={error} />
          </ModalBody>
          <ModalFooter>
            <Button
              type="button"
              size="filter"
              variant="outline"
              disabled={saving}
              onClick={() => setCancelOpen(false)}
            >
              닫기
            </Button>
            <Button
              type="button"
              size="filter"
              variant="brand"
              disabled={saving}
              onClick={() =>
                void state.cancelRequest().then((ok) => {
                  if (ok) setCancelOpen(false);
                })
              }
            >
              {saving ? <Spinner className="size-4 text-white" label="처리 중" /> : "요청 취소"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
      <Modal isOpen={Boolean(state.pendingLeave)} onClose={() => state.setPendingLeave(null)} className="max-w-md">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>변경사항을 취소할까요?</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm text-gray-600">저장하지 않은 변경사항은 반영되지 않습니다.</p>
          </ModalBody>
          <ModalFooter>
            <Button type="button" size="filter" variant="outline" onClick={() => state.setPendingLeave(null)}>
              계속 수정
            </Button>
            <Button
              type="button"
              size="filter"
              variant="brand"
              onClick={() => {
                const action = state.pendingLeave;
                state.setPendingLeave(null);
                action?.();
              }}
            >
              변경사항 취소
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </>
  );
}
