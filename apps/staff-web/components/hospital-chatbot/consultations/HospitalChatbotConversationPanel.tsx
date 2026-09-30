"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { Button, SpinnerBlock, StatusValueBadge, useGlobalAlert } from "@beaulab/ui-admin";

import { LoadErrorState } from "@/components/common/LoadErrorState";
import { api, isApiRequestCanceledError } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { realtime } from "@/lib/common/realtime";
import {
  closeReasonLabel,
  formatDateTime,
  lastSequenceOf,
  mergeMessages,
  normalizeHospitalChatbotConsultation,
  normalizeHospitalChatbotMessage,
  randomClientMessageId,
  type HospitalChatbotConsultationApiItem,
  type HospitalChatbotConsultationRow,
  type HospitalChatbotMessageApiItem,
  type HospitalChatbotMessageRow,
} from "@/lib/hospital-chatbot/consultations";

/** 백엔드 검증과 같은 값이어야 한다(PRD D-17). */
const MAX_MESSAGE_LENGTH = 2000;

const STATUS_HISTORY_LABELS: Record<string, string> = {
  WAITING: "대기",
  CONNECTED: "진행",
  ENDED: "종료",
  CANCELED: "취소",
};

const ACTOR_LABELS: Record<string, string> = {
  HOSPITAL_USER: "병원 사용자",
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

/** 실시간이 끊겨 있어도 대화가 멈추지 않도록 받쳐 주는 주기. */
const FALLBACK_POLL_MS = 5000;

/**
 * 폴링·실시간에서 부르는 새로고침은 실패해도 삼킨다.
 * 다음 주기가 다시 맞춰 주고, 여기서 새는 rejection은 개발 오버레이만 띄운다.
 */
function ignoreRefreshFailure(): void {}

type StatusHistoryApiItem = {
  from_status: string | null;
  to_status: string;
  actor_type: string;
  reason: string | null;
  occurred_at: string | null;
};

type DetailApiItem = HospitalChatbotConsultationApiItem & {
  status_histories?: StatusHistoryApiItem[];
};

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
  const { showAlert } = useGlobalAlert();

  const [consultation, setConsultation] = React.useState<HospitalChatbotConsultationRow | null>(null);
  const [histories, setHistories] = React.useState<StatusHistoryApiItem[]>([]);
  const [messages, setMessages] = React.useState<HospitalChatbotMessageRow[]>([]);
  const [draft, setDraft] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  const logRef = React.useRef<HTMLDivElement | null>(null);
  // 부모가 콜백을 매 렌더마다 새로 만들어도 폴링 effect가 다시 돌지 않게 ref로 든다.
  const onLoadedRef = React.useRef(onLoaded);
  React.useLayoutEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);
  // 폴링 콜백이 매번 새 함수를 보지 않도록 최신 순번만 ref로 들고 있는다.
  const lastSequenceRef = React.useRef(0);

  const currentStaffId = React.useMemo(() => {
    const id = getSession()?.profile?.id;
    if (typeof id === "number") return id;
    const parsed = Number(id);
    return Number.isFinite(parsed) ? parsed : null;
  }, []);

  const isAssigned = consultation !== null && consultation.assignedStaffId === currentStaffId;
  const canSend = consultation?.status === "CONNECTED" && isAssigned;

  const loadConsultation = React.useCallback(async () => {
    const response = await api.get<DetailApiItem>(`/hospital-chatbot/consultations/${consultationId}`, undefined, {
      latestKey: `hospital-chatbot:consultation:${consultationId}`,
    });

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "상담을 불러오지 못했습니다.");
    }

    const row = normalizeHospitalChatbotConsultation(response.data);
    setConsultation(row);
    // 상세 응답에만 실려 온다. 목록 응답으로 갱신될 때 지워지지 않게 있을 때만 바꾼다.
    if (response.data.status_histories) setHistories(response.data.status_histories);
    onLoadedRef.current?.(row);
  }, [consultationId]);

  const loadMessages = React.useCallback(async () => {
    const afterSequence = lastSequenceRef.current;
    const response = await api.get<HospitalChatbotMessageApiItem[]>(
      `/hospital-chatbot/consultations/${consultationId}/messages`,
      afterSequence > 0 ? { after_sequence: afterSequence } : undefined,
      { latestKey: `hospital-chatbot:messages:${consultationId}` },
    );

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "대화를 불러오지 못했습니다.");
    }

    const incoming = response.data.map(normalizeHospitalChatbotMessage);
    if (incoming.length === 0) return;

    setMessages((current) => {
      const merged = mergeMessages(current, incoming);
      lastSequenceRef.current = lastSequenceOf(merged);
      return merged;
    });
  }, [consultationId]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    // 같은 latestKey로 뒤이어 온 요청이 앞선 요청을 끊는다. 끊긴 쪽은 실패가 아니라
    // 화면의 주인이 바뀐 것이므로 에러로 보여 주면 안 된다(StrictMode의 이중 마운트 포함).
    let canceled = false;

    try {
      await loadConsultation();
      await loadMessages();
    } catch (error) {
      if (isApiRequestCanceledError(error)) {
        canceled = true;
        return;
      }

      setLoadError(error instanceof Error ? error.message : "상담을 불러오는 중 오류가 발생했습니다.");
    } finally {
      // 끊긴 요청이 로딩을 내리면 새 요청이 끝나기도 전에 빈 화면이 스친다.
      if (!canceled) setLoading(false);
    }
  }, [loadConsultation, loadMessages]);

  React.useEffect(() => {
    void load();
  }, [load]);

  // 실시간 구독. Reverb가 없으면 아래 폴링만으로 동작한다.
  React.useEffect(() => {
    const echo = realtime();
    if (!echo) return;

    const name = `hospital-chatbot.consultation.${consultationId}`;
    const channel = echo.private(name);

    channel.listen(".hospital-chatbot.message.created", (payload: { message?: HospitalChatbotMessageApiItem }) => {
      if (!payload.message) return;

      // 순번이 건너뛰면 중간이 빈 것이다. 붙이지 않고 서버에서 다시 맞춘다.
      if (payload.message.sequence > lastSequenceRef.current + 1) {
        void loadMessages().catch(ignoreRefreshFailure);
        return;
      }

      setMessages((current) => {
        const merged = mergeMessages(current, [normalizeHospitalChatbotMessage(payload.message!)]);
        lastSequenceRef.current = lastSequenceOf(merged);
        return merged;
      });
    });

    channel.listen(".hospital-chatbot.consultation.changed", () => {
      void loadConsultation().catch(ignoreRefreshFailure);
    });

    return () => {
      echo.leave(name);
    };
  }, [consultationId, loadConsultation, loadMessages]);

  // 실시간이 끊겨 있어도 대화가 멈추지 않게 받쳐 준다.
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden || pending) return;
      void loadMessages().catch(ignoreRefreshFailure);
      void loadConsultation().catch(ignoreRefreshFailure);
    }, FALLBACK_POLL_MS);

    return () => window.clearInterval(timer);
  }, [loadConsultation, loadMessages, pending]);

  React.useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages]);

  const send = React.useCallback(async () => {
    const content = draft.trim();
    if (content === "" || sending) return;

    setSending(true);

    try {
      const response = await api.post<HospitalChatbotMessageApiItem>(
        `/hospital-chatbot/consultations/${consultationId}/messages`,
        { content, client_message_id: randomClientMessageId() },
      );

      if (!isApiSuccess(response)) {
        showAlert({
          variant: "error",
          title: "전송 실패",
          message: response.error.message || "메시지를 보내지 못했습니다.",
        });
        return;
      }

      setDraft("");
      setMessages((current) => {
        const merged = mergeMessages(current, [normalizeHospitalChatbotMessage(response.data)]);
        lastSequenceRef.current = lastSequenceOf(merged);
        return merged;
      });
    } catch {
      showAlert({ variant: "error", title: "전송 실패", message: "메시지를 보내는 중 오류가 발생했습니다." });
    } finally {
      setSending(false);
    }
  }, [consultationId, draft, sending, showAlert]);

  const runAction = React.useCallback(
    async (action: "claim" | "end") => {
      setPending(true);

      try {
        const response = await api.post(`/hospital-chatbot/consultations/${consultationId}/${action}`, {});

        if (!isApiSuccess(response)) {
          showAlert({
            variant: "error",
            title: action === "claim" ? "상담 연결 실패" : "상담 종료 실패",
            message: response.error.message || "요청을 처리하지 못했습니다.",
          });
          return;
        }

        showAlert({
          variant: "success",
          title: action === "claim" ? "상담 연결 완료" : "상담 종료 완료",
          message: action === "claim" ? "이제 메시지를 보낼 수 있습니다." : "상담을 종료했습니다.",
        });
      } catch {
        showAlert({ variant: "error", title: "요청 실패", message: "요청을 처리하는 중 오류가 발생했습니다." });
      } finally {
        setPending(false);
        // 성공이든 실패든 서버 상태를 다시 읽는다. 실패는 대개 다른 상담원이 먼저 가져간 경우다.
        await loadConsultation().catch(ignoreRefreshFailure);
        onChanged?.();
      }
    },
    [consultationId, loadConsultation, onChanged, showAlert],
  );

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
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <StatusValueBadge label={consultation.statusLabel} color={consultation.statusColor} />
          <span className="font-semibold text-gray-800">{consultation.hospitalName}</span>
          <span className="text-sm text-gray-500">요청자 {consultation.requesterName}</span>
          <span className="text-sm text-gray-500">{consultation.requestedAt}</span>
          <span className="text-theme-xs text-gray-400">#{consultation.id}</span>
          {consultation.closeReason ? (
            <span className="text-sm font-medium text-error-600">{consultation.closeReason}</span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {consultation.status === "WAITING" ? (
            <Button type="button" variant="brand" size="sm" disabled={pending} onClick={() => void runAction("claim")}>
              {pending ? "연결 중..." : "상담 연결"}
            </Button>
          ) : null}
          {consultation.status === "CONNECTED" && isAssigned ? (
            <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => void runAction("end")}>
              {pending ? "종료 중..." : "상담 종료"}
            </Button>
          ) : null}
        </div>
      </div>

      {consultation.status === "CONNECTED" && !isAssigned ? (
        <div className="flex-none border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          {consultation.assignedStaffName} 상담원이 담당하는 상담입니다. 읽기만 가능합니다.
        </div>
      ) : null}

      {consultation.contextQna ? (
        <details className="flex-none border-b border-gray-200 bg-white px-4 py-2.5" open>
          <summary className="cursor-pointer text-theme-xs font-bold text-brand-600">
            이 질문을 보다가 상담을 요청했습니다
          </summary>
          <p className="mt-1.5 text-sm font-semibold text-gray-800">{consultation.contextQna.question}</p>
          {consultation.contextQna.answer ? (
            <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-500">
              {consultation.contextQna.answer}
            </p>
          ) : null}
        </details>
      ) : null}

      <div
        ref={logRef}
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-gray-50 p-4"
        role="log"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <p className="m-auto text-sm text-gray-400">아직 주고받은 메시지가 없습니다.</p>
        ) : (
          messages.map((message) => (
            <div
              key={message.sequence}
              className={`flex max-w-[76%] flex-col gap-1 rounded-xl px-3.5 py-2.5 text-sm ${
                message.mine
                  ? "ml-auto bg-brand-500 text-white"
                  : "mr-auto border border-gray-200 bg-white text-gray-700"
              }`}
            >
              {!message.mine && message.sender_name ? (
                <span className="text-theme-xs font-semibold text-gray-500">{message.sender_name}</span>
              ) : null}
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
              <span className={`self-end text-[10px] ${message.mine ? "text-white/75" : "text-gray-400"}`}>
                {message.timeLabel}
              </span>
            </div>
          ))
        )}
      </div>

      {histories.length > 0 ? (
        <details className="flex-none border-t border-gray-200 bg-white px-4 py-2.5">
          <summary className="cursor-pointer text-sm font-semibold text-gray-700">상태 이력 {histories.length}건</summary>
          <ol className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
            {histories.map((history, index) => (
              <li key={`${history.to_status}-${history.occurred_at}-${index}`} className="flex flex-wrap gap-2 text-sm">
                <span className="w-[150px] flex-none text-gray-400">{formatDateTime(history.occurred_at)}</span>
                <span className="font-medium text-gray-700">
                  {statusHistoryLabel(history.from_status)} → {statusHistoryLabel(history.to_status)}
                </span>
                <span className="text-gray-500">{actorLabel(history.actor_type)}</span>
                {history.reason ? <span className="text-gray-500">{closeReasonLabel(history.reason)}</span> : null}
              </li>
            ))}
          </ol>
        </details>
      ) : null}

      <div className="flex flex-none items-center gap-2 border-t border-gray-200 bg-white px-4 py-3">
        <input
          id="hospital-chatbot-message"
          type="text"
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
          className="h-11 flex-1 rounded-lg border border-gray-300 px-3.5 text-sm disabled:bg-gray-100 disabled:text-gray-400"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void send();
          }}
        />
        <Button type="button" variant="brand" disabled={!canSend || sending || draft.trim() === ""} onClick={() => void send()}>
          {sending ? "전송 중..." : "전송"}
        </Button>
      </div>
    </div>
  );
}
