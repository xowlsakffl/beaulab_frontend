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
    const result = await load({
      consultationId,
      afterSequence: self.lastSequence > 0 ? self.lastSequence : null,
      signal: controller.signal,
    });
    if (controller.signal.aborted || self.messagesController !== controller) return;

    result.items.forEach((message) => acceptMessage(self, message, { silent: true }));
    render(self);
  } catch {
    // 조회 실패는 대화를 막지 않는다. 다음 구독 이벤트나 재조회에서 다시 맞춘다.
  }
}

/**
 * 받은 메시지를 대화에 넣는다.
 *
 * 순번으로 중복을 걸러내므로 실시간과 재조회가 같은 메시지를 줘도 한 번만 남는다.
 */
export function acceptMessage(self: HospitalChatbot, message: HospitalChatbotMessage, options: { silent?: boolean } = {}): void {
  if (self.messages.some((item) => item.sequence === message.sequence)) return;

  self.messages.push(message);
  self.messages.sort((left, right) => left.sequence - right.sequence);
  self.lastSequence = Math.max(self.lastSequence, message.sequence);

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
    onMessage: (message) => {
      // 끊겼다 붙는 사이에 놓친 것이 있으면 먼저 메운다.
      if (message.sequence > self.lastSequence + 1) {
        void syncMessages(self, consultationId);
        return;
      }

      acceptMessage(self, message);
      render(self);
    },
    onConsultationChanged: (consultation) => applyConsultation(self, consultation),
  });
}

export function stopRealtime(self: HospitalChatbot): void {
  if (self.unsubscribe === null) return;

  try {
    self.unsubscribe();
  } catch {
    // 해제 실패는 무시한다. 어차피 인스턴스를 버리는 중이다.
  }

  self.unsubscribe = null;
}

export async function sendMessage(self: HospitalChatbot): Promise<void> {
  const send = self.config.sendMessage;
  const consultation = self.consultation;
  const content = self.draft.trim();
  if (!send || !consultation || content === "" || content.length > MAX_MESSAGE_LENGTH) return;

  const clientMessageId = randomClientMessageId();
  self.pendingMessages.push({ clientMessageId, content, failed: false });
  self.draft = "";
  render(self);

  const controller = new AbortController();
  self.sendController = controller;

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

  self.pendingMessages = self.pendingMessages.filter((item) => item.clientMessageId !== clientMessageId);
  self.draft = pending.content;
  render(self);
}
