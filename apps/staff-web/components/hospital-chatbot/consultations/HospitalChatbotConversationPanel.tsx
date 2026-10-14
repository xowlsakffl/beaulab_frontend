"use client";

import React from "react";
import {
  Button,
  SpinnerBlock,
  StatusValueBadge,
  Building2,
  History,
  Send,
  Modal,
  ModalPanel,
  ModalHeader,
  ModalTitle,
  ModalBody,
  Spinner,
  MessageCircleQuestion,
  ChevronDown,
  ArrowDown,
  MessageSquareText,
} from "@beaulab/ui-admin";
import { messageDateLabel } from "@/lib/hospital-chatbot/conversation-display";
import { macroTokenAt, insertMacro, type HospitalChatbotMacro } from "@/lib/hospital-chatbot/message-settings";
import { useHospitalChatbotMacros } from "@/hooks/hospital-chatbot/useHospitalChatbotMacros";
import { OperationHistoryCard } from "@/components/common/OperationHistoryCard";
import { LoadErrorState } from "@/components/common/LoadErrorState";
import { useHospitalChatbotConversation } from "@/hooks/hospital-chatbot/useHospitalChatbotConversation";
import {
  closeReasonLabel,
  HOSPITAL_CHATBOT_CONSULTATION_STATUSES,
  formatDateTime,
  type HospitalChatbotConsultationRow,
} from "@/lib/hospital-chatbot/consultations";

/** 백엔드 검증과 같은 값이어야 한다(PRD D-17). */
const MAX_MESSAGE_LENGTH = 2000;

const STATUS_HISTORY_LABELS: Record<string, string> = {
  WAITING: "대기",
  CONNECTED: "상담 중",
  ENDED: "종료",
  CANCELED: "취소",
};

const ACTOR_LABELS: Record<string, string> = {
  HOSPITAL_USER: "병의원 사용자",
  AGENT: "상담원",
  SYSTEM: "시스템",
};

/** 시작 상태가 없으면 상담이 생긴 순간이다. */
function statusHistoryLabel(status: string | null): string {
  if (!status) return "요청";
  return STATUS_HISTORY_LABELS[status] ?? status;
}

function actorLabel(actor: string): string {
  return ACTOR_LABELS[actor] ?? actor;
}

type HospitalChatbotConversationPanelProps = {
  consultationId: number;
  /** 연결·종료처럼 목록에도 보이는 변화가 있으면 알린다. 왼쪽 목록이 다시 읽는다. */
  onChanged?: () => void;
  /** 상담을 읽을 때마다 알린다. 링크로 들어온 상담이 어느 탭에 있는지는 읽어 봐야 안다. */
  onLoaded?: (consultation: HospitalChatbotConsultationRow) => void;
};

/**
 * 오른쪽 대화 패널. 상담 하나의 상태·맥락·메시지·이력을 보여 주고 메시지를 보낸다.
 *
 * 부모가 준 높이를 다 쓴다. 메시지 영역만 스크롤되고 머리와 입력칸은 고정이다.
 */
export function HospitalChatbotConversationPanel({
  consultationId,
  onChanged,
  onLoaded,
}: HospitalChatbotConversationPanelProps) {
  const {
    consultation,
    histories,
    messages,
    draft,
    setDraft,
    loading,
    loadError,
    sending,
    pending,
    logRef,
    isAssigned,
    canProcess,
    canSend,
    load,
    send,
    runAction,
    hasOlder,
    loadingOlder,
    olderError,
    loadOlder,
    onLogScroll,
    realtimeReady,
    realtimeConfigured,
    newMessageCount,
    scrollToLatest,
  } = useHospitalChatbotConversation({ consultationId, onChanged, onLoaded });

  const [repliesOpen, setRepliesOpen] = React.useState(false);
  const {
    macros,
    loading: macrosLoading,
    error: macrosError,
    reload: reloadMacros,
  } = useHospitalChatbotMacros(canProcess);
  const [caret, setCaret] = React.useState(0);
  const [dismissedToken, setDismissedToken] = React.useState<string | null>(null);
  const [activeMacro, setActiveMacro] = React.useState(0);
  const token = macroTokenAt(draft, caret);
  const tokenKey = token ? `${draft}:${caret}` : null;
  const shortcutOpen = token !== null && dismissedToken !== tokenKey;
  const visibleMacros = macros.filter(
    (macro) => !shortcutOpen || macro.shortcut.toLowerCase().startsWith(token?.query ?? ""),
  );
  const showMacros = (repliesOpen || shortcutOpen) && canSend;
  const composerRef = React.useRef<HTMLTextAreaElement>(null);
  const chooseMacro = (macro: HospitalChatbotMacro) => {
    const next = insertMacro(draft, macro.content, shortcutOpen ? token : null);
    if (next.length > MAX_MESSAGE_LENGTH) return;
    const position = shortcutOpen && token ? token.start + macro.content.length : next.length;
    setDraft(next);
    setCaret(position);
    setRepliesOpen(false);
    setDismissedToken(`${next}:${position}`);
    requestAnimationFrame(() => {
      composerRef.current?.focus();
      composerRef.current?.setSelectionRange(position, position);
    });
  };
  React.useLayoutEffect(() => {
    const input = composerRef.current;
    if (input) {
      input.style.height = "44px";
      input.style.height = Math.min(input.scrollHeight, 144) + "px";
    }
  }, [draft, loading]);
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [failedLogo, setFailedLogo] = React.useState<string | null>(null);

  if (loading) return <SpinnerBlock className="flex-1" label="상담 불러오는 중" />;

  if (loadError || consultation === null) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <LoadErrorState title="상담을 불러오지 못했습니다" message={loadError ?? "상담이 없습니다."} />
        <Button type="button" variant="brand" onClick={() => void load()}>
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-none flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-100 bg-gray-50">
            {consultation.logoUrl && failedLogo !== consultation.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- 서버 미디어 URL
              <img
                src={consultation.logoUrl}
                alt=""
                className="size-full object-cover"
                onError={() => setFailedLogo(consultation.logoUrl ?? null)}
              />
            ) : (
              <Building2 aria-hidden="true" className="size-6 text-gray-400" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-semibold text-gray-800">{consultation.hospitalName}</span>
              <StatusValueBadge label={consultation.statusLabel} color={consultation.statusColor} />
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-400">
              <span>요청자: {consultation.requesterName}</span>
              <span>요청시간: {consultation.requestedAt}</span>
              {consultation.closeReason ? <span className="text-error-600">{consultation.closeReason}</span> : null}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            title="히스토리"
            aria-label="히스토리"
            aria-haspopup="dialog"
            onClick={() => setHistoryOpen(true)}
            className="flex size-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            <History className="size-5" />
          </button>
          {canProcess && consultation.status === "CONNECTED" && isAssigned ? (
            <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => void runAction("end")}>
              {pending ? "종료 중..." : "상담 종료"}
            </Button>
          ) : null}
        </div>
      </div>

      {consultation.status === "CONNECTED" && !realtimeReady ? (
        <div role="status" className="flex-none border-b border-gray-100 bg-gray-50 px-5 py-2 text-xs text-gray-500">
          {realtimeConfigured
            ? "실시간 연결 중 · 연결 전까지 10초마다 확인합니다."
            : "실시간 연결 미설정 · 10초마다 확인합니다."}
        </div>
      ) : null}

      {consultation.contextQna ? (
        <details className="group flex-none border-b border-gray-200 bg-gray-50/70 px-5 py-3 sm:px-6" open>
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded text-xs font-medium text-gray-500 focus-visible:outline-2 focus-visible:outline-brand-500 [&::-webkit-details-marker]:hidden">
            <MessageCircleQuestion aria-hidden="true" className="size-4 shrink-0 text-gray-400" />
            마지막으로 확인한 질문
            <ChevronDown
              aria-hidden="true"
              className="ml-auto size-4 shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-3 ml-1.5 border-l-2 border-brand-200 pl-4">
            <p className="text-sm leading-6 font-medium break-words text-gray-800">
              {consultation.contextQna.question}
            </p>
          </div>
        </details>
      ) : null}

      <div
        ref={logRef}
        onScroll={onLogScroll}
        className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto bg-white px-5 py-6 sm:px-6"
        role="log"
        aria-live="polite"
      >
        {hasOlder ? (
          <Button type="button" variant="outline" size="sm" disabled={loadingOlder} onClick={() => void loadOlder()}>
            {loadingOlder ? "불러오는 중..." : "이전 대화 불러오기"}
          </Button>
        ) : null}
        {olderError ? (
          <p role="alert" className="text-sm text-error-600">
            {olderError}
          </p>
        ) : null}
        {messages.length === 0 ? (
          <div className="m-auto flex flex-col items-center gap-4 py-6">
            {canProcess && consultation.status === "WAITING" ? (
              <>
                <Button
                  type="button"
                  variant="brand"
                  size="sm"
                  className="h-11 min-w-36 px-6 text-sm"
                  disabled={pending}
                  onClick={() => void runAction("claim")}
                >
                  {pending ? "연결 중..." : "상담 연결"}
                </Button>
                <p className="text-center text-xs leading-5 text-gray-400">
                  상담을 연결하면 병의원과 대화를 시작할 수 있습니다.
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-400">아직 주고받은 메시지가 없습니다.</p>
            )}
          </div>
        ) : (
          messages.map((message, index) => (
            <React.Fragment key={message.sequence}>
              {messageDateLabel(message.created_at) &&
              (index === 0 ||
                messageDateLabel(message.created_at) !== messageDateLabel(messages[index - 1].created_at)) ? (
                <div className="my-2 flex items-center gap-4 text-xs text-gray-400">
                  <span className="h-px flex-1 bg-gray-100" />
                  <span>{messageDateLabel(message.created_at)}</span>
                  <span className="h-px flex-1 bg-gray-100" />
                </div>
              ) : null}
              <div
                className={`flex max-w-[88%] items-start gap-2.5 sm:max-w-[78%] ${message.mine ? "ml-auto" : "mr-auto"}`}
              >
                {!message.mine ? (
                  <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-100 bg-gray-50">
                    {consultation.logoUrl && failedLogo !== consultation.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- 서버 미디어 URL
                      <img
                        src={consultation.logoUrl}
                        alt=""
                        className="size-full object-cover"
                        onError={() => setFailedLogo(consultation.logoUrl ?? null)}
                      />
                    ) : (
                      <Building2 aria-hidden="true" className="size-6 text-gray-400" />
                    )}
                  </span>
                ) : null}
                <div className="min-w-0">
                  <div
                    className={`rounded-lg px-4 py-2.5 text-sm leading-6 ${message.mine ? "rounded-tr-sm bg-brand-500 text-white" : "rounded-tl-sm bg-gray-100 text-gray-800"}`}
                  >
                    <p className="[overflow-wrap:anywhere] break-words whitespace-pre-wrap">{message.content}</p>
                  </div>
                  <div
                    className={`mt-1.5 flex flex-wrap gap-x-2 text-[11px] leading-4 text-gray-400 ${message.mine ? "justify-end" : ""}`}
                  >
                    {!message.mine && message.sender_name ? <span>{message.sender_name}</span> : null}
                    <span>{message.timeLabel}</span>
                  </div>
                </div>
              </div>
            </React.Fragment>
          ))
        )}
      </div>

      {newMessageCount > 0 ? (
        <div className="flex justify-center py-2">
          <button
            type="button"
            onClick={scrollToLatest}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-brand-600 shadow-sm"
          >
            새 메시지 {newMessageCount}개 <ArrowDown aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      <Modal isOpen={historyOpen} onClose={() => setHistoryOpen(false)} className="mx-4 w-[calc(100%-2rem)] max-w-3xl">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>히스토리</ModalTitle>
          </ModalHeader>
          <ModalBody className="mt-5 overflow-x-auto">
            <OperationHistoryCard
              variant="content"
              histories={histories
                .map((history, index) => ({
                  id: index + 1,
                  action: "STATE_UPDATED",
                  action_label: history.from_status ? "상태 변경" : "상담 요청",
                  actor_label: actorLabel(history.actor_type),
                  created_at: history.occurred_at,
                  reason: history.reason ? closeReasonLabel(history.reason) : null,
                  changes: [
                    {
                      field_key: "status",
                      field_label: "상담 상태",
                      before_value: history.from_status,
                      after_value: history.to_status,
                      before_display: statusHistoryLabel(history.from_status),
                      after_display: statusHistoryLabel(history.to_status),
                    },
                  ],
                }))
                .reverse()}
              meta={null}
              loading={false}
              onPageChange={() => {}}
              formatDateTime={(value) => formatDateTime(value ?? null)}
              statusLabel={statusHistoryLabel}
              statusBadgeColor={(status) =>
                HOSPITAL_CHATBOT_CONSULTATION_STATUSES.find((item) => item.value === status)?.color ?? "gray"
              }
            />
          </ModalBody>
        </ModalPanel>
      </Modal>

      {canProcess && (
        <div className="relative flex flex-none items-end gap-2 border-t border-gray-200 bg-white px-4 py-3">
          <button
            type="button"
            aria-label="자주 쓰는 답변"
            title="자주 쓰는 답변"
            aria-expanded={showMacros}
            disabled={!canSend || sending}
            onClick={() => {
              setRepliesOpen(!showMacros);
              setDismissedToken(tokenKey);
              setActiveMacro(0);
            }}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-40"
          >
            <MessageSquareText className="size-5" />
          </button>
          {showMacros ? (
            <div
              role="dialog"
              aria-label="자주 쓰는 답변"
              className="absolute right-4 bottom-full left-4 z-10 mb-2 max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white p-2 shadow-lg"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setRepliesOpen(false);
                  setDismissedToken(tokenKey);
                  composerRef.current?.focus();
                }
              }}
            >
              {macrosLoading ? (
                <SpinnerBlock className="min-h-16" label="매크로 불러오는 중" />
              ) : macrosError ? (
                <div className="p-3 text-sm text-error-600">
                  {macrosError}
                  <button type="button" className="ml-2 underline" onClick={reloadMacros}>
                    다시 시도
                  </button>
                </div>
              ) : visibleMacros.length === 0 ? (
                <p className="p-3 text-sm text-gray-400">등록된 매크로가 없습니다.</p>
              ) : (
                visibleMacros.map((reply, index) => (
                  <button
                    key={reply.shortcut}
                    type="button"
                    disabled={
                      insertMacro(draft, reply.content, shortcutOpen ? token : null).length > MAX_MESSAGE_LENGTH
                    }
                    className={`block w-full rounded px-3 py-2 text-left hover:bg-gray-50 disabled:opacity-40 ${index === activeMacro ? "bg-gray-50" : ""}`}
                    onClick={() => chooseMacro(reply)}
                  >
                    <span className="block text-sm font-medium text-gray-800">#{reply.shortcut}</span>
                    <span className="mt-1 block text-xs leading-5 text-gray-500">{reply.content}</span>
                  </button>
                ))
              )}
            </div>
          ) : null}
          <textarea
            ref={composerRef}
            rows={1}
            id="hospital-chatbot-message"
            autoComplete="off"
            value={draft}
            maxLength={MAX_MESSAGE_LENGTH}
            disabled={!canSend || sending}
            placeholder={
              consultation.status !== "CONNECTED"
                ? "연결 중인 상담에서만 메시지를 보낼 수 있습니다."
                : isAssigned
                  ? "메시지를 입력하세요."
                  : "담당 상담원만 메시지를 보낼 수 있습니다."
            }
            aria-label="상담 메시지 입력"
            className="h-11 max-h-36 min-w-0 flex-1 resize-none rounded-lg border-0 bg-transparent px-2 py-3 text-sm placeholder:text-gray-400 focus:ring-2 focus:ring-brand-100 focus:outline-none disabled:text-gray-400"
            onChange={(event) => {
              setDraft(event.target.value);
              setCaret(event.target.selectionStart);
              setActiveMacro(0);
              setDismissedToken(null);
            }}
            onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
              if (showMacros && event.key === "Escape") {
                event.preventDefault();
                setRepliesOpen(false);
                setDismissedToken(tokenKey);
                return;
              }
              if (showMacros && !macrosLoading && !macrosError && visibleMacros.length > 0 && !event.shiftKey) {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveMacro(
                    (current) =>
                      (current + (event.key === "ArrowDown" ? 1 : -1) + visibleMacros.length) % visibleMacros.length,
                  );
                  return;
                }
                if (event.key === "Enter") {
                  event.preventDefault();
                  chooseMacro(visibleMacros[Math.min(activeMacro, visibleMacros.length - 1)]);
                  return;
                }
              }
              if (showMacros && event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                return;
              }
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              void send();
            }}
          />
          <button
            type="button"
            title="전송"
            aria-label="전송"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white transition-colors hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canSend || sending || draft.trim() === ""}
            onClick={() => void send()}
          >
            {sending ? (
              <Spinner className="text-white" label="전송 중" />
            ) : (
              <Send aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
