"use client";

import { useEffect, useState } from "react";
import { isApiRequestCanceledError } from "@beaulab/api-client/web";
import {
  ActionErrorBanner,
  Button,
  Modal,
  ModalBody,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  SpinnerBlock,
  ReviewRequestSummary,
  ReviewStatusIcon,
} from "@beaulab/ui-admin";
import { hospitalApi } from "@/lib/common/api";
import { notificationDate, type HospitalNotificationDetail } from "@/lib/notification";
import { ProfileChangeComparison } from "@/components/hospital-profile/ProfileChangeComparison";
import { useHospitalNotifications } from "./HospitalNotificationProvider";

export function HospitalNotificationDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { read } = useHospitalNotifications();
  const [detail, setDetail] = useState<HospitalNotificationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setDetail(null);
    setLoading(true);
    setError("");
    void (async () => {
      try {
        const result = await hospitalApi.get<HospitalNotificationDetail>(`/notifications/${id}`, undefined, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (!result.success) {
          setError(result.error.message);
          return;
        }
        setDetail(result.data);
        setLoading(false);
        // 벨·목록 조회는 유지하고, 열린 상세를 성공적으로 불러온 알림만 읽는다.
        if (!result.data.read_at && document.visibilityState === "visible") await read(id, controller.signal);
      } catch (cause) {
        if (!controller.signal.aborted && !isApiRequestCanceledError(cause))
          setError(cause instanceof Error ? cause.message : "알림을 확인하지 못했습니다.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [id, read, revision]);
  const rejectionReason = detail?.status === "REJECTED" ? detail.request?.decision_reason || detail.body || "" : "";
  return (
    <Modal
      isOpen
      onClose={onClose}
      className={`mx-4 w-[calc(100%-2rem)] ${detail?.request ? "max-w-4xl" : "max-w-xl"}`}
    >
      <ModalPanel className="flex max-h-[85dvh] min-h-0 flex-col overflow-hidden">
        <ModalHeader className="shrink-0">
          <ModalTitle>{detail?.request ? "변경 요청 상세" : "알림 내용"}</ModalTitle>
        </ModalHeader>
        <ModalBody className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain">
          {error && <ActionErrorBanner message={error} />}
          {loading ? (
            <SpinnerBlock className="min-h-64" />
          ) : (
            detail && (
              <div className="space-y-5">
                {!detail.request && (
                  <div className="flex items-start gap-3">
                    <ReviewStatusIcon status={detail.status} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="text-[13px] leading-5 font-semibold text-gray-900">{detail.title}</h3>
                      <time dateTime={detail.created_at} className="block text-xs text-gray-500">
                        {notificationDate(detail.created_at)}
                      </time>
                    </div>
                  </div>
                )}
                {detail.request ? (
                  <ProfileChangeComparison request={detail.request} />
                ) : rejectionReason ? (
                  <ReviewRequestSummary reason={rejectionReason} />
                ) : detail.body ? (
                  <p className="text-[13px] leading-6 text-gray-600">{detail.body}</p>
                ) : null}
              </div>
            )
          )}
          {error && (
            <Button type="button" variant="outline" size="filter" onClick={() => setRevision((value) => value + 1)}>
              다시 시도
            </Button>
          )}
        </ModalBody>
      </ModalPanel>
    </Modal>
  );
}
