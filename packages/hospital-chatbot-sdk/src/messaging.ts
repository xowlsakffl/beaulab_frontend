import type { HospitalChatbot } from "./chatbot";
import { MAX_MESSAGE_LENGTH, randomClientMessageId } from "./format";
import type { HospitalChatbotMessage } from "./types";
import { applyConsultation } from "./consultation";
import { render } from "./views";

/**
 * 메시지 동기화·수신·전송.
 *
 * 인스턴스 상태를 그대로 다뤄야 해서 클래스를 인자로 받는다.
 */

export async function syncMessages(self: HospitalChatbot, consultationId: number): Promise<void> {
  const load = self.config.loadMessages;
  if (!load) return;

  self.messagesController?.abort();
  const controller = new AbortController();
  self.messagesController = controller;

  try {
    const initial = self.lastSequence === 0;
    let cursor = self.lastSequence;
    while (true) {
      const result = await load({
        consultationId,
        afterSequence: cursor > 0 ? cursor : null,
        signal: controller.signal,
      });
      if (
        controller.signal.aborted ||
        self.messagesController !== controller ||
        self.consultation?.id !== consultationId
      )
        return;

      if (initial) self.hasOlder = result.hasOlder ?? false;
      const nextCursor = result.items.reduce((latest, message) => Math.max(latest, message.sequence), cursor);
      // 최초 최근 목록과 이후 REST 응답이 확인한 구간만 동기화 기준으로 삼는다.
      self.lastSequence = Math.max(self.lastSequence, nextCursor);
      result.items.forEach((message) => acceptMessage(self, message, { silent: true }));
      render(self);
      if (initial || result.items.length < 200 || nextCursor <= cursor) break;
      cursor = nextCursor;
    }
  } catch {
    // 조회 실패는 대화를 막지 않는다. 다음 구독 이벤트나 재조회에서 다시 맞춘다.
  }
}

/**
 * 받은 메시지를 대화에 넣는다.
 *
 * 순번으로 중복을 걸러내므로 실시간과 재조회가 같은 메시지를 줘도 한 번만 남는다.
 */
export function acceptMessage(
  self: HospitalChatbot,
  message: HospitalChatbotMessage,
  options: { silent?: boolean } = {},
): void {
  if (self.consultation?.id !== message.consultation_id) return;
  if (message.client_message_id !== null) {
    self.pendingMessages = self.pendingMessages.filter(
      (pending) => pending.clientMessageId !== message.client_message_id,
    );
  }
  if (self.messages.some((item) => item.sequence === message.sequence)) return;

  self.messages.push(message);
  self.messages.sort((left, right) => left.sequence - right.sequence);
  for (const item of self.messages) {
    if (item.sequence === self.lastSequence + 1) self.lastSequence = item.sequence;
  }

  // 낙관적으로 그려 둔 내 메시지는 서버 응답이 오면 치운다.
  if (message.client_message_id !== null) {
    self.pendingMessages = self.pendingMessages.filter(
      (pending) => pending.clientMessageId !== message.client_message_id,
    );
  }

  if (!options.silent) {
    self.config.onEvent?.({
      type: "message-received",
      consultationId: message.consultation_id,
      sequence: message.sequence,
    });
  }
}

export function startRealtime(self: HospitalChatbot, consultationId: number): void {
  const subscribe = self.config.subscribeConsultation;
  if (!subscribe || self.unsubscribe) return;

  self.unsubscribe = subscribe({
    consultationId,
    onConnectionChange: (ready) => {
      if (self.consultation?.id !== consultationId) return;
      self.realtimeReady = ready;
      if (ready && self.isOpen) void self.syncConsultation();
    },
    onInvalidated: () => {
      if (self.consultation?.id === consultationId) void self.syncConsultation();
    },
    onMessage: (message) => {
      if (self.consultation?.id !== consultationId) return;
      // 끊겼다 붙는 사이에 놓친 것이 있으면 먼저 메운다.
      if (message.sequence > self.lastSequence + 1) {
        void syncMessages(self, consultationId);
        return;
      }

      acceptMessage(self, message);
      render(self);
    },
    onConsultationChanged: (consultation) => {
      if (self.consultation?.id === consultationId) applyConsultation(self, consultation);
    },
  });
}

export function stopRealtime(self: HospitalChatbot): void {
  self.realtimeReady = false;
  if (self.unsubscribe === null) return;

  try {
    self.unsubscribe();
  } catch {
    // 해제 실패는 무시한다. 어차피 인스턴스를 버리는 중이다.
  }

  self.unsubscribe = null;
}

export async function sendMessage(self: HospitalChatbot, retryId?: string): Promise<void> {
  const send = self.config.sendMessage;
  const consultation = self.consultation;
  const retry = retryId ? self.pendingMessages.find((item) => item.clientMessageId === retryId && item.failed) : null;
  if (retryId && !retry) return;
  const content = retry?.content ?? self.draft.trim();
  if (
    self.sendController ||
    !send ||
    !consultation ||
    consultation.status !== "CONNECTED" ||
    content === "" ||
    content.length > MAX_MESSAGE_LENGTH
  )
    return;

  const clientMessageId = retry?.clientMessageId ?? randomClientMessageId();
  if (retry) retry.failed = false;
  else {
    self.pendingMessages.push({ clientMessageId, content, failed: false });
    self.draft = "";
  }
  const controller = new AbortController();
  self.sendController = controller;
  render(self);

  try {
    const message = await send({
      consultationId: consultation.id,
      content,
      clientMessageId,
      signal: controller.signal,
    });
    // destroy() 이후 늦게 도착한 응답은 버린다.
    if (controller.signal.aborted) return;

    acceptMessage(self, message, { silent: true });
    if (message.sequence > self.lastSequence) void syncMessages(self, consultation.id);
    self.config.onEvent?.({
      type: "message-sent",
      consultationId: message.consultation_id,
      sequence: message.sequence,
    });
  } catch {
    if (controller.signal.aborted) return;
    // 실패한 말풍선은 남겨 두고 다시 보낼 수 있게 표시한다. 입력한 내용을 잃지 않는다.
    const pending = self.pendingMessages.find((item) => item.clientMessageId === clientMessageId);
    if (pending) pending.failed = true;
  } finally {
    if (self.sendController === controller) self.sendController = null;
    if (!controller.signal.aborted) render(self);
  }
}

export function retryPending(self: HospitalChatbot, clientMessageId: string): void {
  const pending = self.pendingMessages.find((item) => item.clientMessageId === clientMessageId);
  if (!pending) return;

  void sendMessage(self, clientMessageId);
}

export async function loadOlderMessages(self: HospitalChatbot): Promise<void> {
  const load = self.config.loadMessages;
  const consultation = self.consultation;
  const before = self.messages[0]?.sequence;
  if (!load || !consultation || !before || !self.hasOlder || self.loadingOlder) return;
  self.loadingOlder = true;
  self.olderError = null;
  render(self);
  const controller = new AbortController();
  self.olderController = controller;
  try {
    const result = await load({
      consultationId: consultation.id,
      afterSequence: null,
      beforeSequence: before,
      signal: controller.signal,
    });
    if (controller.signal.aborted || self.consultation?.id !== consultation.id) return;
    const height = self.body?.scrollHeight ?? 0;
    const top = self.body?.scrollTop ?? 0;
    result.items.forEach((message) => acceptMessage(self, message, { silent: true }));
    self.hasOlder = result.hasOlder ?? false;
    self.loadingOlder = false;
    render(self);
    if (self.body) self.body.scrollTop = top + self.body.scrollHeight - height;
  } catch {
    if (!controller.signal.aborted) self.olderError = "이전 대화를 불러오지 못했습니다. 다시 시도해 주세요.";
  } finally {
    if (!controller.signal.aborted) {
      self.loadingOlder = false;
      render(self);
    }
  }
}
