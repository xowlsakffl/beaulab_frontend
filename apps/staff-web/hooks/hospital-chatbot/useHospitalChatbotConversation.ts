"use client";
import { watchSubscription } from "@/lib/hospital-chatbot/realtime-subscription";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { useGlobalAlert } from "@beaulab/ui-admin";
import { api, isApiRequestCanceledError } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { announceNotificationRead } from "@/lib/notification/view-read";
import { useHospitalChatbotPermissions } from "./useHospitalChatbotPermissions";
import { realtime } from "@/lib/common/realtime";
import {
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

const FALLBACK_POLL_MS = 10_000;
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

export function useHospitalChatbotConversation({
  consultationId,
  onChanged,
  onLoaded,
}: HospitalChatbotConversationPanelProps) {
  const { showAlert } = useGlobalAlert();
  const { canProcess } = useHospitalChatbotPermissions();

  const [consultation, setConsultation] = React.useState<HospitalChatbotConsultationRow | null>(null);
  const [histories, setHistories] = React.useState<StatusHistoryApiItem[]>([]);
  const [messages, setMessages] = React.useState<HospitalChatbotMessageRow[]>([]);
  const [draft, setDraft] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [realtimeReady, setRealtimeReady] = React.useState(false);
  const [newMessageCount, setNewMessageCount] = React.useState(0);
  const [atBottom, setAtBottom] = React.useState(true);
  const [realtimeConfigured, setRealtimeConfigured] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  const [hasOlder, setHasOlder] = React.useState(false);
  const [loadingOlder, setLoadingOlder] = React.useState(false);
  const [olderError, setOlderError] = React.useState<string | null>(null);
  const messagesRef = React.useRef<HospitalChatbotMessageRow[]>([]);
  const requestController = React.useRef<AbortController | null>(null);
  const olderPending = React.useRef(false);
  const sendPending = React.useRef(false);
  const pendingMessage = React.useRef<{ content: string; clientMessageId: string } | null>(null);
  const followBottom = React.useRef(true);
  const scrollAnchor = React.useRef<{ height: number; top: number } | null>(null);
  const logRef = React.useRef<HTMLDivElement | null>(null);
  // 부모가 콜백을 매 렌더마다 새로 만들어도 폴링 effect가 다시 돌지 않게 ref로 든다.
  const onLoadedRef = React.useRef(onLoaded);
  React.useLayoutEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);
  // 내 전송 응답의 최대 순번이 아니라 REST 조회가 확인한 순번이다.
  const lastSequenceRef = React.useRef(0);
  const messageLoadVersion = React.useRef(0);
  const initializing = React.useRef(true);

  const currentStaffId = React.useMemo(() => {
    const id = getSession()?.profile?.id;
    if (typeof id === "number") return id;
    const parsed = Number(id);
    return Number.isFinite(parsed) ? parsed : null;
  }, []);

  const isAssigned = consultation !== null && consultation.assignedStaffId === currentStaffId;
  const canSend = canProcess && consultation?.status === "CONNECTED" && isAssigned;

  const loadConsultation = React.useCallback(
    async (initial = false) => {
      if (initializing.current && !initial) return;
      const response = await api.get<DetailApiItem>(`/hospital-chatbot/consultations/${consultationId}`, undefined, {
        latestKey: `hospital-chatbot:consultation:${consultationId}`,
        signal: requestController.current?.signal,
      });

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "상담을 불러오지 못했습니다.");
      }

      const row = normalizeHospitalChatbotConsultation(response.data);
      setConsultation(row);
      // 상세 응답에만 실려 온다. 목록 응답으로 갱신될 때 지워지지 않게 있을 때만 바꾼다.
      if (response.data.status_histories) setHistories(response.data.status_histories);
      onLoadedRef.current?.(row);
    },
    [consultationId],
  );

  const acceptMessages = React.useCallback((incoming: HospitalChatbotMessageRow[]) => {
    if (incoming.length === 0) return;
    const latest = lastSequenceOf(messagesRef.current);
    if (latest > 0 && !followBottom.current) {
      setNewMessageCount(
        (count) => count + incoming.filter((message) => message.sequence > latest && !message.mine).length,
      );
    }
    const merged = mergeMessages(messagesRef.current, incoming);
    messagesRef.current = merged;
    setMessages(merged);
  }, []);

  const loadMessages = React.useCallback(
    async (initial = false) => {
      if (initializing.current && !initial) return;
      const version = ++messageLoadVersion.current;
      const signal = requestController.current?.signal;
      let afterSequence = lastSequenceRef.current;
      const firstPage = afterSequence === 0;
      while (true) {
        const response = await api.get<HospitalChatbotMessageApiItem[]>(
          `/hospital-chatbot/consultations/${consultationId}/messages`,
          afterSequence > 0 ? { after_sequence: afterSequence } : undefined,
          { latestKey: `hospital-chatbot:messages:${consultationId}`, signal },
        );
        if (signal?.aborted || version !== messageLoadVersion.current) return;

        if (!isApiSuccess(response)) {
          throw new Error(response.error.message || "대화를 불러오지 못했습니다.");
        }

        if (afterSequence === 0) setHasOlder(Boolean((response.meta as { has_older?: boolean } | null)?.has_older));
        const page = response.data.map(normalizeHospitalChatbotMessage);
        const nextSequence = lastSequenceOf(page);
        lastSequenceRef.current = Math.max(lastSequenceRef.current, nextSequence);
        acceptMessages(page);
        if (firstPage || response.data.length < 200 || nextSequence <= afterSequence) break;
        afterSequence = nextSequence;
      }
    },
    [consultationId, acceptMessages],
  );

  const loadOlder = React.useCallback(async () => {
    const before = messagesRef.current[0]?.sequence;
    if (!before || olderPending.current || !hasOlder) return;
    olderPending.current = true;
    setLoadingOlder(true);
    setOlderError(null);
    try {
      const response = await api.get<HospitalChatbotMessageApiItem[]>(
        `/hospital-chatbot/consultations/${consultationId}/messages`,
        { before_sequence: before },
        { signal: requestController.current?.signal },
      );
      if (!isApiSuccess(response)) throw new Error(response.error.message || "이전 대화를 불러오지 못했습니다.");
      const log = logRef.current;
      if (log) scrollAnchor.current = { height: log.scrollHeight, top: log.scrollTop };
      setHasOlder(Boolean((response.meta as { has_older?: boolean } | null)?.has_older));
      acceptMessages(response.data.map(normalizeHospitalChatbotMessage));
    } catch (error) {
      if (!isApiRequestCanceledError(error)) setOlderError("이전 대화를 불러오지 못했습니다. 다시 시도해 주세요.");
    } finally {
      olderPending.current = false;
      setLoadingOlder(false);
    }
  }, [consultationId, hasOlder, acceptMessages]);

  const load = React.useCallback(async () => {
    initializing.current = true;
    setLoading(true);
    setLoadError(null);

    // 같은 latestKey로 뒤이어 온 요청이 앞선 요청을 끊는다. 끊긴 쪽은 실패가 아니라
    // 화면의 주인이 바뀐 것이므로 에러로 보여 주면 안 된다(StrictMode의 이중 마운트 포함).
    let canceled = false;

    try {
      await loadConsultation(true);
      await loadMessages(true);
    } catch (error) {
      if (isApiRequestCanceledError(error)) {
        canceled = true;
        return;
      }

      setLoadError(error instanceof Error ? error.message : "상담을 불러오는 중 오류가 발생했습니다.");
    } finally {
      // 끊긴 요청이 로딩을 내리면 새 요청이 끝나기도 전에 빈 화면이 스친다.
      if (!canceled) {
        initializing.current = false;
        setLoading(false);
      }
    }
  }, [loadConsultation, loadMessages]);

  React.useEffect(() => {
    const controller = new AbortController();
    requestController.current = controller;
    void load();
    return () => controller.abort();
  }, [load]);

  // 실시간 구독. Reverb가 없으면 아래 폴링만으로 동작한다.
  React.useEffect(() => {
    const echo = realtime();
    setRealtimeConfigured(Boolean(echo));
    if (!echo) return;

    const name = `hospital-chatbot.consultation.${consultationId}`;
    const channel = echo.private(name);
    const stop = watchSubscription(echo.connector.pusher.connection, channel, (ready) => {
      setRealtimeReady(ready);
    });

    channel.listen(".hospital-chatbot.message.created", () => {
      void loadMessages().catch(ignoreRefreshFailure);
    });

    channel.listen(".hospital-chatbot.consultation.changed", () => {
      void loadConsultation().catch(ignoreRefreshFailure);
    });

    return () => {
      stop();
      echo.leave(name);
    };
  }, [consultationId, loadConsultation, loadMessages, acceptMessages]);

  // 실시간이 끊겨 있어도 대화가 멈추지 않게 받쳐 준다.
  React.useEffect(() => {
    if (realtimeReady) return;
    if (consultation?.status === "ENDED" || consultation?.status === "CANCELED") return;
    const timer = window.setInterval(() => {
      if (document.hidden || pending) return;
      void loadMessages().catch(ignoreRefreshFailure);
      void loadConsultation().catch(ignoreRefreshFailure);
    }, FALLBACK_POLL_MS);

    return () => window.clearInterval(timer);
  }, [loadConsultation, loadMessages, pending, consultation?.status, realtimeReady]);

  React.useEffect(() => {
    const resume = () => {
      if (document.hidden) return;
      void loadMessages().catch(ignoreRefreshFailure);
      void loadConsultation().catch(ignoreRefreshFailure);
    };
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [loadMessages, loadConsultation]);

  React.useLayoutEffect(() => {
    const log = logRef.current;
    if (!log) return;
    if (scrollAnchor.current) {
      log.scrollTop = scrollAnchor.current.top + log.scrollHeight - scrollAnchor.current.height;
      scrollAnchor.current = null;
    } else if (followBottom.current) {
      log.scrollTop = log.scrollHeight;
    }
  }, [messages, loading, hasOlder]);

  const onLogScroll = React.useCallback(() => {
    const log = logRef.current;
    if (log) {
      followBottom.current = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
      setAtBottom(followBottom.current);
      if (followBottom.current) setNewMessageCount(0);
    }
  }, []);

  const scrollToLatest = React.useCallback(() => {
    followBottom.current = true;
    setAtBottom(true);
    setNewMessageCount(0);
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, []);

  const readSequence = React.useRef(0);
  // 최초 조회가 끝나기 전에 구독 재조회가 같은 요청을 취소하면 로딩이 끝나지 않는다.
  React.useEffect(() => {
    if (loading || !realtimeReady) return;
    void loadMessages().catch(ignoreRefreshFailure);
    void loadConsultation().catch(ignoreRefreshFailure);
  }, [loading, realtimeReady, loadMessages, loadConsultation]);

  React.useEffect(() => {
    if (loading || !atBottom || !messages.length) return;
    let disposed = false;
    let inFlight = false;
    const mark = async () => {
      if (document.hidden || !document.hasFocus() || !followBottom.current || inFlight) return;
      const sequence = lastSequenceRef.current;
      if (sequence <= readSequence.current) return;
      inFlight = true;
      try {
        const response = await api.post<{ unread_count: number }>(
          `/hospital-chatbot/consultations/${consultationId}/read`,
          { sequence },
        );
        if (disposed || !isApiSuccess(response)) return;
        readSequence.current = sequence;
        if (currentStaffId !== null) announceNotificationRead(String(currentStaffId));
        window.dispatchEvent(
          new CustomEvent("hospital-chatbot:read", {
            detail: { id: consultationId, count: response.data.unread_count },
          }),
        );
      } catch {
        // 다음 수신 또는 화면 복귀 때 다시 기록한다.
      } finally {
        inFlight = false;
      }
    };
    const timer = setTimeout(() => void mark(), 0);
    const resume = () => {
      void mark();
    };
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      disposed = true;
      clearTimeout(timer);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [consultationId, messages, loading, atBottom, currentStaffId]);

  const send = React.useCallback(async () => {
    const content = draft.trim();
    if (!canSend || content === "" || content.length > 2000 || sendPending.current) return;
    sendPending.current = true;
    if (!pendingMessage.current || pendingMessage.current.content !== content) {
      pendingMessage.current = { content, clientMessageId: randomClientMessageId() };
    }
    const messageToSend = pendingMessage.current;

    setSending(true);

    try {
      const response = await api.post<HospitalChatbotMessageApiItem>(
        `/hospital-chatbot/consultations/${consultationId}/messages`,
        { content, client_message_id: messageToSend.clientMessageId },
        undefined,
        { signal: requestController.current?.signal },
      );

      if (!isApiSuccess(response)) {
        showAlert({
          variant: "error",
          title: "전송 실패",
          message: response.error.message || "메시지를 보내지 못했습니다.",
        });
        return;
      }

      pendingMessage.current = null;
      setDraft("");
      scrollToLatest();
      acceptMessages([normalizeHospitalChatbotMessage(response.data)]);
      void loadMessages().catch(ignoreRefreshFailure);
    } catch (error) {
      if (isApiRequestCanceledError(error)) return;
      showAlert({ variant: "error", title: "전송 실패", message: "메시지를 보내는 중 오류가 발생했습니다." });
    } finally {
      sendPending.current = false;
      setSending(false);
    }
  }, [consultationId, draft, canSend, showAlert, acceptMessages, scrollToLatest, loadMessages]);

  const runAction = React.useCallback(
    async (action: "claim" | "end") => {
      if (!canProcess || pending) return;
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
        await loadMessages().catch(ignoreRefreshFailure);
        onChanged?.();
      }
    },
    [canProcess, pending, consultationId, loadConsultation, loadMessages, onChanged, showAlert],
  );

  return {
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
  };
}
