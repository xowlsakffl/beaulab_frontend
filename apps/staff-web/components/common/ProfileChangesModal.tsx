"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActionErrorBanner,
  ArrowLeft,
  Button,
  ChangeComparisonTable,
  DataTable,
  Modal,
  ModalBody,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  ReviewRequestSummary,
  SpinnerBlock,
  StatusValueBadge,
  useGlobalAlert,
  type DataTableMeta,
} from "@beaulab/ui-admin";
import { isApiRequestCanceledError } from "@beaulab/api-client/web";
import { api } from "@/lib/common/api";
import { formatKoreaDateTime } from "@/lib/common/date-time";
import { resolveMediaUrl, type MediaAsset } from "@/lib/hospital/detail";
import { reviewAllowStatusColor } from "@/lib/common/review-status";
import { labelReviewStatus } from "@/lib/hospital/list";
import { AllowStatusConfirmModal } from "@/components/common/AllowStatusControls";
import { useUnreadNotificationRows } from "@/hooks/notification/useUnreadNotificationRows";

type ReviewState = "PENDING" | "REVIEWING" | "APPROVED" | "REJECTED" | "CANCELLED";
type RequestSummary = {
  id: number;
  status: ReviewState;
  created_at: string;
  processed_at: string | null;
  requester: string;
  processor: string | null;
  decision_reason: string | null;
  changed_fields: string[];
};
type RequestDetail = RequestSummary & {
  fields: {
    key: string;
    label: string;
    before: { text: string; media: RequestMedia[] };
    after: { text: string; media: RequestMedia[] };
  }[];
};
type RequestMedia = MediaAsset & { id: number; name: string };
type Props = {
  hospitalId: number;
  entity?: "hospital" | "doctor";
  initialRequestId?: number | null;
  hospitalName: string;
  canProcess: boolean;
  onClose: () => void;
  onChanged: () => void;
};
const statusLabel = (status: ReviewState) => (status === "CANCELLED" ? "취소" : labelReviewStatus(status));
const requestErrors = (details: unknown): Record<string, string> => {
  if (!details || typeof details !== "object" || !("errors" in details)) return {};
  const errors = details.errors;
  if (!errors || typeof errors !== "object") return {};
  return Object.fromEntries(
    Object.entries(errors).flatMap(([key, value]) => {
      const message = Array.isArray(value) ? value[0] : value;
      return typeof message === "string" ? [[key, message]] : [];
    }),
  );
};

export function ProfileChangesModal({
  hospitalId,
  entity = "hospital",
  initialRequestId,
  hospitalName,
  canProcess,
  onClose,
  onChanged,
}: Props) {
  const { showAlert } = useGlobalAlert();
  const [rows, setRows] = useState<RequestSummary[]>([]);
  const unreadRowClass = useUnreadNotificationRows(rows, entity === "doctor" ? "doctor_profile_change_request" : "hospital_profile_change_request");
  const [meta, setMeta] = useState<DataTableMeta | null>(null);
  const [page, setPage] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [highlightedId, setHighlightedId] = useState<number | null>(initialRequestId ?? null);
  const listContainer = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<RequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"REVIEWING" | "APPROVED" | "REJECTED" | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const alive = useRef(true);
  const base = `/${entity === "doctor" ? "doctors" : "hospitals"}/${hospitalId}/profile-change-requests`;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    let current = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setDetail(null);
    void (async () => {
      try {
        if (selectedId) {
          const result = await api.get<RequestDetail>(`${base}/${selectedId}`, undefined, {
            signal: controller.signal,
          });
          if (!current) return;
          if (result.success) setDetail(result.data);
          else setError(result.error.message);
        } else {
          const result = await api.get<RequestSummary[]>(
            base,
            { page: page ?? undefined, per_page: 10, focus_id: initialRequestId ?? undefined },
            { signal: controller.signal },
          );
          if (!current) return;
          if (result.success) {
            setRows(result.data);
            setMeta(result.meta as DataTableMeta);
          } else setError(result.error.message);
        }
      } catch (cause) {
        if (current && !isApiRequestCanceledError(cause)) setError("변경 요청을 불러오지 못했습니다.");
      } finally {
        if (current) setLoading(false);
      }
    })();
    return () => {
      current = false;
      controller.abort();
    };
  }, [base, page, selectedId, revision, initialRequestId]);
  useEffect(() => {
    if (loading || selectedId || !highlightedId) return;
    listContainer.current
      ?.querySelector(`[data-profile-request-id="${highlightedId}"]`)
      ?.closest("tr")
      ?.scrollIntoView({ block: "nearest" });
  }, [loading, selectedId, highlightedId, rows]);
  const decide = useCallback(async () => {
    if (!detail || !pending || !canProcess || inFlight.current) return;
    if (pending === "REJECTED" && !reason.trim()) {
      setReasonError("반려 사유를 입력해 주세요.");
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await api.patch<RequestDetail>(`${base}/${detail.id}`, {
        status: pending,
        reason: reason.trim() || null,
      });
      if (!alive.current) return;
      if (!result.success) {
        const errors = requestErrors(result.error.details);
        if (errors.reason) setReasonError(errors.reason);
        const message = Object.entries(errors).find(([key]) => key !== "reason")?.[1];
        setError(message || (errors.reason ? "" : result.error.message));
        return;
      }
      setDetail(result.data);
      setPending(null);
      setReason("");
      setRows((current) => current.map((row) => (row.id === result.data.id ? result.data : row)));
      showAlert({
        variant: "success",
        title: "처리 완료",
        message: `변경 요청을 ${statusLabel(pending)} 처리했습니다.`,
      });
      onChanged();
    } catch (cause) {
      if (alive.current && !isApiRequestCanceledError(cause))
        setError("변경 요청을 처리하지 못했습니다. 다시 확인해 주세요.");
    } finally {
      inFlight.current = false;
      if (alive.current) setSaving(false);
    }
  }, [base, detail, pending, canProcess, reason, onChanged, showAlert]);
  const openAction = (status: typeof pending) => {
    setPending(status);
    setReason("");
    setReasonError("");
    setError("");
  };
  return (
    <>
      <Modal
        isOpen
        onClose={() => {
          if (!saving && !pending) onClose();
        }}
        className="mx-4 w-[calc(100%-2rem)] max-w-5xl"
      >
        <ModalPanel className="flex max-h-[88dvh] min-h-0 flex-col overflow-hidden">
          <ModalHeader className="shrink-0">
            <ModalTitle>{selectedId ? "변경 요청 상세" : "변경 요청 목록"}</ModalTitle>
            <ModalDescription>{hospitalName}</ModalDescription>
          </ModalHeader>
          <ModalBody className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {selectedId ? (
              loading ? (
                <SpinnerBlock className="min-h-64" />
              ) : detail ? (
                <div className="space-y-4">
                  <ReviewRequestSummary reason={detail.decision_reason} />
                  <ChangeComparisonTable
                    rows={detail.fields.map((field) => ({
                      ...field,
                      before: {
                        text: field.before.text,
                        media: field.before.media.map((media) => ({
                          id: media.id!,
                          url: resolveMediaUrl(media) || "",
                          name: media.name || "파일",
                          isImage: Boolean(media.mime_type?.startsWith("image/")),
                        })),
                      },
                      after: {
                        text: field.after.text,
                        media: field.after.media.map((media) => ({
                          id: media.id!,
                          url: resolveMediaUrl(media) || "",
                          name: media.name || "파일",
                          isImage: Boolean(media.mime_type?.startsWith("image/")),
                        })),
                      },
                    }))}
                  />
                </div>
              ) : null
            ) : (
              <div ref={listContainer}>
                <DataTable
                  variant="embedded"
                  stickyHeader={false}
                  tableClassName="w-full table-fixed"
                  rows={rows}
                  getRowKey={(row) => row.id}
                  getRowClassName={(row) =>
                    row.id === highlightedId ? "bg-brand-25 hover:bg-brand-50" : unreadRowClass(row)
                  }
                  loading={loading}
                  loadingVariant="spinner"
                  error={error}
                  emptyText="등록된 변경 요청이 없습니다."
                  meta={meta}
                  hideFooterSummary
                  onGoPage={setPage}
                  onRowClick={(row) => {
                    setSelectedId(row.id);
                    setHighlightedId(null);
                    setPending(null);
                  }}
                  columns={[
                    {
                      key: "status",
                      header: "검수상태",
                      headerClassName: "w-20 px-3 text-left",
                      cellClassName: "px-3",
                      render: (row) => (
                        <span data-profile-request-id={row.id}>
                          <StatusValueBadge
                            label={statusLabel(row.status)}
                            color={reviewAllowStatusColor(row.status)}
                          />
                        </span>
                      ),
                    },
                    {
                      key: "fields",
                      header: "변경 항목",
                      headerClassName: "px-3 text-left",
                      cellClassName: "px-3 text-xs text-gray-700",
                      render: (row) => row.changed_fields.join(", "),
                    },
                    {
                      key: "requester",
                      header: "신청자",
                      headerClassName: "w-36 px-3 text-left",
                      cellClassName: "px-3 text-xs text-gray-700",
                      render: (row) => row.requester,
                    },
                    {
                      key: "created_at",
                      header: "신청일시",
                      headerClassName: "w-36 px-3 text-left",
                      cellClassName: "px-3 text-xs whitespace-nowrap text-gray-600",
                      render: (row) => formatKoreaDateTime(row.created_at),
                    },
                    {
                      key: "processor",
                      header: "담당자",
                      headerClassName: "w-32 px-3 text-left",
                      cellClassName: "px-3 text-xs text-gray-700",
                      render: (row) => row.processor || "-",
                    },
                    {
                      key: "processed_at",
                      header: "처리일시",
                      headerClassName: "w-36 px-3 text-left",
                      cellClassName: "px-3 text-xs whitespace-nowrap text-gray-600",
                      render: (row) => (row.processed_at ? formatKoreaDateTime(row.processed_at) : "-"),
                    },
                  ]}
                />
              </div>
            )}
            {selectedId && error && !pending && (
              <div className="mt-3">
                <ActionErrorBanner message={error} />
              </div>
            )}
            {error && !detail && (
              <Button
                type="button"
                size="filter"
                variant="outline"
                className="mt-3"
                onClick={() => setRevision((value) => value + 1)}
              >
                다시 시도
              </Button>
            )}
          </ModalBody>
          {selectedId && (
            <ModalFooter className="shrink-0">
              <Button
                type="button"
                size="filter"
                variant="outline"
                className="mr-auto"
                disabled={saving}
                onClick={() => {
                  setSelectedId(null);
                  setDetail(null);
                }}
              >
                <ArrowLeft className="size-4" />
                목록
              </Button>
              {canProcess && detail && ["PENDING", "REVIEWING"].includes(detail.status) && !loading && (
                <>
                  {detail.status === "PENDING" && (
                    <Button type="button" size="filter" variant="outline" onClick={() => openAction("REVIEWING")}>
                      검수
                    </Button>
                  )}
                  <Button type="button" size="filter" variant="outline" onClick={() => openAction("REJECTED")}>
                    반려
                  </Button>
                  <Button type="button" size="filter" variant="brand" onClick={() => openAction("APPROVED")}>
                    승인
                  </Button>
                </>
              )}
            </ModalFooter>
          )}
        </ModalPanel>
      </Modal>
      <AllowStatusConfirmModal
        pending={pending ? { allowStatus: pending, reason } : null}
        title="변경 요청 처리"
        subjectLabel={`${entity === "doctor" ? "의료진" : "병의원"} 정보 변경 요청을`}
        labelStatus={(status) => statusLabel(status as ReviewState)}
        updating={saving}
        error={reasonError || error || null}
        reasonInputId="profile-change-rejection"
        reasonMultiline
        onReasonChange={(value) => {
          setReason(value);
          setReasonError("");
          setError("");
        }}
        onClose={() => {
          if (!saving) openAction(null);
        }}
        onConfirm={() => void decide()}
      />
    </>
  );
}
