"use client";
import React from "react";
import Link from "next/link";
import { DeleteIconButton } from "@beaulab/ui-admin";
import { useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import { ApiRequestTimeoutError } from "@beaulab/api-client/web";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  CategoryBadgeList,
  StatusValueBadge,
  DataTable,
  Modal,
  ModalPanel,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  SpinnerBlock,
  useGlobalAlert,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { useRouter } from "next/navigation";
import { resolveMediaAssetUrl } from "@/lib/common/media";
import { api } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { LoadErrorState } from "@/components/common/LoadErrorState";
import { ALLOW_STATUS_BUTTON_CLASS_NAME } from "@/components/common/AllowStatusControls";
import { formatLocalDateTime as dateTime } from "@/lib/common/date-time";
import {
  CONSULTATION_PATH,
  CONSULTATION_PERMISSIONS,
  safeReturnTo,
  money,
  type ConsultationDetail as Detail,
  type Quote,
} from "@/lib/remote-consultation/types";
import { Section, MemberInfo, ApplicationSections, ApprovalBadge } from "./ConsultationSections";
import { ConsultationAssignmentModal } from "./ConsultationAssignmentModal";
export default function ConsultationDetail({
  id,
  view = "application",
  quoteId,
}: {
  id: number;
  view?: "application" | "quotes" | "quote";
  quoteId?: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = safeReturnTo(params.get("returnTo"));
  const suffix = `?returnTo=${encodeURIComponent(returnTo)}`;
  const [data, setData] = React.useState<Detail | null>(null);
  const [quote, setQuote] = React.useState<Quote | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [deleteQuote, setDeleteQuote] = React.useState<Quote | null>(null);
  const [statusChange, setStatusChange] = React.useState<"REVIEWING" | "REJECTED" | null>(null);
  const { showAlert } = useGlobalAlert();
  const auth = getSession()?.auth;
  const canChangeStatus = hasPermission(auth, CONSULTATION_PERMISSIONS.statusUpdate);
  const canAssign = hasPermission(auth, CONSULTATION_PERMISSIONS.assign);
  React.useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setQuote(null);
    setError(null);
    void (async () => {
      try {
        const [response, quoteResponse] = await Promise.all([
          api.get<Detail>(`/remote-consultations/${id}`, undefined, { signal: controller.signal }),
          quoteId
            ? api.get<Quote>(`/remote-consultations/${id}/quotes/${quoteId}`, undefined, { signal: controller.signal })
            : Promise.resolve(null),
        ]);
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(response.error.message);
        if (quoteResponse && !isApiSuccess(quoteResponse)) throw new Error(quoteResponse.error.message);
        setData(response.data);
        setQuote(quoteResponse && isApiSuccess(quoteResponse) ? quoteResponse.data : null);
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "신청 내용을 불러오지 못했습니다.");
      }
    })();
    return () => controller.abort();
  }, [id, quoteId]);
  const approve = async () => {
    if (pending || !canChangeStatus) return;
    setPending(true);
    try {
      const response = await api.post<Detail>(`/remote-consultations/${id}/approve`, {});
      if (!isApiSuccess(response)) throw new Error(response.error.message);
      setData(response.data);
      setConfirm(false);
      showAlert({
        variant: "success",
        title: "승인 완료",
        message: "상담 신청을 승인했습니다.",
      });
    } catch (e) {
      if (e instanceof ApiRequestTimeoutError) {
        // A timed-out POST may already have committed. Do not automatically approve again.
        try {
          const latest = await api.get<Detail>(`/remote-consultations/${id}`);
          if (isApiSuccess(latest)) {
            setData(latest.data);
            if (latest.data.approval_status === "APPROVED") {
              setConfirm(false);
              showAlert({
                variant: "success",
                title: "승인 완료",
                message: "상담 신청을 승인했습니다.",
              });
              return;
            }
          }
        } catch {
          // Keep the result unknown when the confirmation request also fails.
        }
      }
      showAlert({
        variant: "error",
        title: e instanceof ApiRequestTimeoutError ? "승인 결과 확인 필요" : "승인 실패",
        message: e instanceof Error ? e.message : "승인하지 못했습니다.",
      });
    } finally {
      setPending(false);
    }
  };
  const changeStatus = async () => {
    if (pending || !statusChange || !canChangeStatus) return;
    setPending(true);
    try {
      const response = await api.patch<Detail>(`/remote-consultations/${id}/status`, { status: statusChange });
      if (!isApiSuccess(response)) throw new Error(response.error.message);
      setData(response.data);
      setStatusChange(null);
    } catch (e) {
      if (e instanceof ApiRequestTimeoutError) {
        try {
          const latest = await api.get<Detail>(`/remote-consultations/${id}`);
          if (isApiSuccess(latest)) {
            setData(latest.data);
            if (latest.data.approval_status === statusChange) {
              setStatusChange(null);
              return;
            }
          }
        } catch {
          /* Keep the result unknown; never retry the mutation automatically. */
        }
      }
      showAlert({
        variant: "error",
        title: e instanceof ApiRequestTimeoutError ? "상태 변경 결과 확인 필요" : "상태 변경 실패",
        message: e instanceof Error ? e.message : "상태를 변경하지 못했습니다.",
      });
    } finally {
      setPending(false);
    }
  };
  const updateAssignment = async (operation: { hospitalIds: number[] } | { quoteId: number }) => {
    if (pending || !canAssign) return;
    setPending(true);
    try {
      const response =
        "hospitalIds" in operation
          ? await api.post<Detail>(`/remote-consultations/${id}/quotes`, { hospital_ids: operation.hospitalIds })
          : await api.delete<Detail>(`/remote-consultations/${id}/quotes/${operation.quoteId}`);
      if (!isApiSuccess(response)) throw new Error(response.error.message);
      setData(response.data);
      setAssignOpen(false);
      setDeleteQuote(null);
    } catch (e) {
      // Reconcile with the server, especially when a timed-out mutation may have committed.
      try {
        const latest = await api.get<Detail>(`/remote-consultations/${id}`);
        if (isApiSuccess(latest)) {
          setData(latest.data);
          const applied =
            "hospitalIds" in operation
              ? operation.hospitalIds.every((hospitalId) =>
                  latest.data.quotes.some((q) => q.hospital_id === hospitalId),
                )
              : !latest.data.quotes.some((q) => q.id === operation.quoteId);
          if (applied) {
            setAssignOpen(false);
            setDeleteQuote(null);
            return;
          }
          if (!["PENDING", "REVIEWING"].includes(latest.data.approval_status)) {
            setAssignOpen(false);
            setDeleteQuote(null);
          }
        }
      } catch {
        /* Preserve the original error when reconciliation also fails. */
      }
      showAlert({
        variant: "error",
        title: "배정 변경 확인",
        message: e instanceof Error ? e.message : "배정을 변경하지 못했습니다.",
      });
    } finally {
      setPending(false);
    }
  };
  if (error) return <LoadErrorState title="비대면 상담을 불러오지 못했습니다" message={error} />;
  if (!data)
    return <SpinnerBlock className="min-h-[60vh]" spinnerClassName="size-10" label="상담 상세 정보를 불러오는 중" />;
  const canReview = data.approval_status === "PENDING" || data.approval_status === "REVIEWING";
  const detailPath = `${CONSULTATION_PATH}/${id}`;
  const columns: DataTableColumn<Quote>[] = [
    {
      key: "id",
      header: "ID",
      render: (q) => q.id,
    },
    { key: "requested", header: "신청일", render: () => dateTime(data.created_at) },
    { key: "answered", header: "상담완료일", render: (q) => dateTime(q.answered_at) },
    { key: "selection", header: "병의원선택", render: (q) => (q.selection_type === "SELECTED" ? "선택" : "랜덤") },
    { key: "hospital", header: "병의원", render: (q) => q.hospital_name },
    {
      key: "parts",
      header: "수술부위",
      render: (q) => (
        <CategoryBadgeList
          values={(q.status === "ANSWERED" ? q.quoted_categories : q.matched_categories).map(
            (category) => category.name,
          )}
        />
      ),
    },
    {
      key: "status",
      header: "상담여부",
      render: (q) => (
        <StatusValueBadge
          label={q.status === "ANSWERED" ? "상담" : "미상담"}
          color={q.status === "ANSWERED" ? "success" : "info"}
        />
      ),
    },
    { key: "amount", header: "총예상금액", render: (q) => (q.total_amount === null ? "-" : money(q.total_amount)) },
    {
      key: "events",
      header: "추천이벤트",
      render: (q) => (q.recommended_events.length ? `${q.recommended_events.length}개` : "-"),
    },
  ];
  if (canAssign && canReview)
    columns.push({
      key: "delete",
      header: "삭제",
      render: (q) => (
        <DeleteIconButton
          title="견적 삭제"
          aria-label={`${q.hospital_name} 견적 삭제`}
          disabled={pending || q.status !== "WAITING" || !!q.answered_at}
          onClick={(event) => {
            event.stopPropagation();
            setDeleteQuote(q);
          }}
        />
      ),
    });
  const tableColumns = columns.map((column) => ({
    ...column,
    headerClassName: "px-2 py-3 text-left font-semibold text-theme-xs text-gray-600",
    cellClassName: "px-2 py-4 text-start align-top text-gray-800",
  }));
  return (
    <div className="min-w-0 space-y-4">
      <MemberInfo
        data={data}
        action={
          view === "application" && canChangeStatus ? (
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["PENDING", "신청"],
                  ["REVIEWING", "검수"],
                  ["APPROVED", "승인"],
                  ["REJECTED", "반려"],
                ] as const
              ).map(([status, label]) => (
                <Button
                  key={status}
                  variant={data.approval_status === status ? "brand" : "outline"}
                  className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                  aria-label={status === "APPROVED" ? "신청 승인" : label}
                  disabled={pending || !canReview || status === "PENDING" || data.approval_status === status}
                  onClick={() => {
                    if (status === "APPROVED") setConfirm(true);
                    else if (status === "REVIEWING" || status === "REJECTED") setStatusChange(status);
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          ) : view !== "quotes" ? (
            <ApprovalBadge status={data.approval_status} />
          ) : null
        }
      />
      {view === "quotes" ? (
        <>
          <DataTable
            stickyHeader={false}
            title="견적 상세"
            footerRight={
              canAssign && canReview ? (
                <span title={data.assigned_count >= 6 ? "최대 6곳까지 배정할 수 있습니다." : undefined}>
                  <Button
                    variant="brand"
                    disabled={pending || data.assigned_count >= 6}
                    onClick={() => setAssignOpen(true)}
                  >
                    직접 배정
                  </Button>
                </span>
              ) : undefined
            }
            columns={tableColumns}
            tableClassName="w-full min-w-[1100px]"
            rows={data.quotes}
            getRowKey={(q) => q.id}
            emptyText="배정된 병의원이 없습니다."
            hideFooterSummary
            getRowClassName={(q) => (q.status === "WAITING" ? "cursor-default! hover:bg-transparent!" : undefined)}
            onRowClick={(q) => {
              if (q.status === "ANSWERED") router.push(`${detailPath}/quotes/${q.id}${suffix}`);
            }}
          />
        </>
      ) : (
        <>
          <ApplicationSections data={data} />
          {view === "quote" && quote?.status === "ANSWERED" ? (
            <>
              <div className="grid min-w-0 gap-4 md:grid-cols-2">
                <Section title="답변">
                  <p className="text-sm leading-6 break-words whitespace-pre-wrap text-gray-700">
                    {quote.answer || "등록된 답변이 없습니다."}
                  </p>
                </Section>
                <Section
                  title="관심부위 예상견적"
                  className="flex min-h-36 flex-col"
                  contentClassName="flex flex-1 items-end justify-end"
                >
                  <p
                    aria-label="총 예상비용"
                    className="min-w-0 text-right text-4xl leading-tight font-bold break-all text-gray-900"
                  >
                    {money(quote.total_amount)}
                  </p>
                </Section>
              </div>
              <Section title="추천 이벤트">
                {quote.recommended_events.length ? (
                  <div className="grid gap-4 md:grid-cols-3">
                    {quote.recommended_events.map((event) => (
                      <Link
                        key={event.id}
                        href={`/ads-manage/events/${event.id}`}
                        className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-white p-3 transition hover:border-brand-200 hover:bg-brand-50/40"
                      >
                        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 text-[11px] font-semibold text-gray-400">
                          {event.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolveMediaAssetUrl({ url: event.image_url }) ?? undefined}
                              alt={event.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            "이벤트"
                          )}
                        </div>
                        <div className="flex min-h-20 min-w-0 flex-1 items-center">
                          <p className="truncate text-sm font-semibold text-gray-800" title={event.title}>
                            {event.title}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">추천 이벤트가 없습니다.</p>
                )}
              </Section>
            </>
          ) : null}
        </>
      )}
      {assignOpen ? (
        <ConsultationAssignmentModal
          remaining={Math.max(0, 6 - data.assigned_count)}
          consultationId={id}
          pending={pending}
          onClose={() => setAssignOpen(false)}
          onAssign={(hospitalIds) => updateAssignment({ hospitalIds })}
        />
      ) : null}
      <Modal
        isOpen={deleteQuote !== null}
        onClose={() => {
          if (!pending) setDeleteQuote(null);
        }}
        className="mx-4 w-full max-w-md"
        aria-label="견적 삭제"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>견적 삭제</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm leading-6 text-gray-700">{deleteQuote?.hospital_name} 견적을 삭제하시겠습니까?</p>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" disabled={pending} onClick={() => setDeleteQuote(null)}>
              취소
            </Button>
            <Button
              variant="brand"
              disabled={pending}
              onClick={() => {
                if (deleteQuote) void updateAssignment({ quoteId: deleteQuote.id });
              }}
            >
              {pending ? "처리 중..." : "삭제"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
      <Modal
        isOpen={statusChange !== null}
        onClose={() => {
          if (!pending) setStatusChange(null);
        }}
        className="mx-4 w-full max-w-md"
        aria-label="승인상태 변경"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>승인상태 변경</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm leading-6 text-gray-700">
              해당 신청을 {statusChange === "REJECTED" ? "반려" : "검수"} 상태로 변경하시겠습니까?
            </p>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" disabled={pending} onClick={() => setStatusChange(null)}>
              취소
            </Button>
            <Button variant="brand" disabled={pending} onClick={() => void changeStatus()}>
              {pending ? "처리 중..." : "확인"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
      <Modal
        isOpen={confirm}
        onClose={() => {
          if (!pending) setConfirm(false);
        }}
        className="mx-4 w-full max-w-lg"
        aria-label="상담 신청 승인"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>상담 신청 승인</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm leading-6 text-gray-700">해당 상담 신청을 승인하시겠습니까?</p>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" size="sm" disabled={pending} onClick={() => setConfirm(false)}>
              취소
            </Button>
            <Button variant="brand" size="sm" disabled={pending} onClick={() => void approve()}>
              {pending ? "승인 중..." : "승인"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </div>
  );
}
