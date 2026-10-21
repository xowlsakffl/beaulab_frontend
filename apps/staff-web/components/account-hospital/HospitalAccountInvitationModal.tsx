"use client";

import React from "react";
import {
  ArrowLeft,
  Button,
  DataTable,
  InputField,
  Label,
  Mail,
  Modal,
  ModalBody,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  Send,
  SpinnerBlock,
  type DataTableMeta,
  StatusValueBadge,
} from "@beaulab/ui-admin";

import { useHospitalAccountInvitations } from "@/hooks/account-hospital/useHospitalAccountInvitations";
import {
  formatHospitalAccountInvitationDateTime,
  hospitalAccountInvitationStatusColor,
  type HospitalAccountInvitation,
  type HospitalAccountInvitationSourceType,
} from "@/lib/account-hospital/invitation";

type HospitalAccountInvitationModalProps = {
  isOpen: boolean;
  sourceType: HospitalAccountInvitationSourceType;
  sourceId: number;
  hospitalName: string;
  initialEmail?: string | null;
  canSend: boolean;
  onClose: () => void;
};

type InvitationModalFlow = "history" | "send";

export function HospitalAccountInvitationModal({
  isOpen,
  sourceType,
  sourceId,
  hospitalName,
  initialEmail,
  canSend,
  onClose,
}: HospitalAccountInvitationModalProps) {
  const [flow, setFlow] = React.useState<InvitationModalFlow>("history");
  const {
    invitations,
    meta,
    recipientEmail,
    setRecipientEmail,
    resetRecipientEmail,
    emailError,
    setEmailError,
    loadError,
    isLoading,
    isSubmitting,
    reset,
    sendInvitation,
    setPage,
  } = useHospitalAccountInvitations({
    enabled: isOpen && flow === "history",
    sourceType,
    sourceId,
    initialEmail,
  });

  React.useEffect(() => {
    if (!isOpen) return;

    setFlow("history");
    reset();
  }, [isOpen, reset]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSend || isSubmitting) return;

    if (await sendInvitation()) {
      setFlow("history");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => undefined : onClose}
      className={`mx-4 w-[calc(100%-2rem)] ${flow === "send" && canSend ? "max-w-lg" : "max-w-3xl"}`}
    >
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>{flow === "history" ? "계정 생성 이메일 내역" : "계정 생성 이메일 전송"}</ModalTitle>
          <ModalDescription>{hospitalName || "병의원"}</ModalDescription>
        </ModalHeader>

        {flow === "history" || !canSend ? (
          <>
            <ModalBody>
              <InvitationHistoryList
                invitations={invitations}
                meta={meta}
                loading={isLoading}
                error={loadError}
                onPageChange={setPage}
              />
            </ModalBody>
            {canSend ? (
              <ModalFooter>
                <Button
                  type="button"
                  variant="brand"
                  size="sm"
                  onClick={() => {
                    resetRecipientEmail();
                    setFlow("send");
                  }}
                >
                  <Mail className="size-4" />
                  계정 생성 이메일 전송
                </Button>
              </ModalFooter>
            ) : null}
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <ModalBody>
              <div>
                <Label htmlFor="hospital-account-invitation-email">수신 이메일</Label>
                <InputField
                  id="hospital-account-invitation-email"
                  type="email"
                  autoComplete="off"
                  value={recipientEmail}
                  placeholder="계정 생성 링크를 받을 이메일을 입력해 주세요."
                  error={Boolean(emailError)}
                  className="mt-2 bg-white"
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setRecipientEmail(event.target.value);
                    setEmailError(null);
                  }}
                />
                {emailError ? <p className="mt-1 text-xs text-error-500">{emailError}</p> : null}
              </div>
            </ModalBody>
            <ModalFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => {
                  setEmailError(null);
                  setFlow("history");
                }}
              >
                <ArrowLeft className="size-4" />
                이전
              </Button>
              <Button type="submit" variant="brand" size="sm" disabled={isSubmitting}>
                {isSubmitting ? <Mail className="size-4 animate-pulse" /> : <Send className="size-4" />}
                {isSubmitting ? "전송 중..." : "전송"}
              </Button>
            </ModalFooter>
          </form>
        )}
      </ModalPanel>
    </Modal>
  );
}

type InvitationHistoryListProps = {
  invitations: HospitalAccountInvitation[];
  meta: DataTableMeta | null;
  loading: boolean;
  error: string | null;
  onPageChange: (page: number) => void;
};

function InvitationHistoryList({ invitations, meta, loading, error, onPageChange }: InvitationHistoryListProps) {
  if (loading) {
    return <SpinnerBlock className="min-h-64" spinnerClassName="size-7" label="발송 내역 불러오는 중" />;
  }

  if (error) {
    return <div className="flex min-h-64 items-center justify-center text-center text-sm text-error-500">{error}</div>;
  }

  if (invitations.length === 0) {
    return <div className="flex min-h-64 items-center justify-center text-sm text-gray-500">발송 내역이 없습니다.</div>;
  }

  return (
    <DataTable
      variant="embedded"
      tableClassName="w-full table-fixed"
      rows={invitations}
      getRowKey={(row) => row.id}
      meta={meta}
      hideFooterSummary
      onGoPage={onPageChange}
      columns={[
        {
          key: "status",
          header: "상태",
          headerClassName: "w-20",
          render: (row) => (
            <StatusValueBadge label={row.status.label} color={hospitalAccountInvitationStatusColor(row.status.code)} />
          ),
        },
        {
          key: "email",
          header: "수신 이메일",
          render: (row) => <span className="break-all">{row.recipient_email || "-"}</span>,
        },
        {
          key: "sent_at",
          header: "발송일",
          headerClassName: "w-36",
          cellClassName: "px-3 text-xs whitespace-nowrap text-gray-600",
          render: (row) => formatHospitalAccountInvitationDateTime(row.sent_at ?? row.created_at),
        },
        {
          key: "expires_at",
          header: "만료일",
          headerClassName: "w-36",
          cellClassName: "px-3 text-xs whitespace-nowrap text-gray-600",
          render: (row) => formatHospitalAccountInvitationDateTime(row.expires_at),
        },
        {
          key: "sender",
          header: "발송 관리자",
          headerClassName: "w-36",
          render: (row) => <span className="break-words">{row.created_by_staff?.name?.trim() || "-"}</span>,
        },
      ]}
    />
  );
}
