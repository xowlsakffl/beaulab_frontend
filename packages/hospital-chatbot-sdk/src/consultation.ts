import type { HospitalChatbot } from "./chatbot";
import { closedNotice, isActiveConsultation } from "./format";
import { startRealtime, stopRealtime, syncMessages } from "./messaging";
import type { HospitalChatbotConsultation } from "./types";
import { render } from "./views";

/**
 * 상담 상태를 서버와 맞추고 요청·취소·종료를 수행한다.
 */

export async function syncConsultation(self: HospitalChatbot): Promise<void> {
  const load = self.config.loadActiveConsultation;
  if (!load) return;

  self.consultationController?.abort();
  const controller = new AbortController();
  self.consultationController = controller;

  try {
    const consultation = await load({ signal: controller.signal });
    if (controller.signal.aborted || self.consultationController !== controller) return;
    applyConsultation(self, consultation);
  } catch {
    // 조회 실패는 Q&A 사용을 막지 않는다. 다음 폴링에서 다시 시도한다.
  }
}

/**
 * 상담 상태를 반영하고 화면을 맞춘다.
 *
 * 상담이 끝나거나 취소되면 Q&A 메뉴로 돌아간다. 답변을 읽는 중이었다면 그 화면은 유지한다.
 */
export function applyConsultation(self: HospitalChatbot, next: HospitalChatbotConsultation | null): void {
  const previous = self.consultation;
  const previousStatus = previous?.status ?? null;
  if (previous && next && previous.id !== next.id) {
    if (isActiveConsultation(previous)) {
      self.actionController?.abort();
      self.actionController = null;
      self.consultationPending = false;
      self.consultationIntent = null;
    }
    stopRealtime(self);
    self.stopConsultationTimers();
    self.messagesController?.abort();
    self.olderController?.abort();
    self.sendController?.abort();
    self.sendController = null;
    self.messages = [];
    self.pendingMessages = [];
    self.lastSequence = 0;
    self.hasOlder = false;
    self.loadingOlder = false;
    self.olderError = null;
    self.draft = "";
    self.contextQnaId = null;
    self.consultationError = null;
  }
  self.consultation = next;

  if (next && (next.id !== previous?.id || next.status !== previousStatus)) {
    self.config.onEvent?.({
      type: "consultation-status-changed",
      consultationId: next.id,
      status: next.status,
    });
  }

  if (next && isActiveConsultation(next)) {
    self.closedNotice = null;
    self.state = next.status === "WAITING" ? "waiting" : "connected";
    self.startConsultationTimers();

    // 대기 중에도 구독한다. 상담 채널이 연결 사실을 바로 실어 오므로
    // 폴링 주기를 기다리지 않고 전환된다.
    startRealtime(self, next.id);

    if (next.status === "CONNECTED") {
      // 연결 직후와 재접속 직후에 대화를 맞춘다.
      void syncMessages(self, next.id);
    }

    render(self);
    self.renderFooter();
    return;
  }

  stopRealtime(self);
  self.stopConsultationTimers();

  // 진행 중이던 상담이 사라졌다. 상담원이 종료했거나 대기 시간이 초과된 것이다.
  // 화면을 말없이 Q&A로 되돌리면 사용자는 무슨 일이 있었는지 알 수 없다.
  const wasActive = previous !== null && isActiveConsultation(previous);
  if (wasActive) {
    self.messages = [];
    self.pendingMessages = [];
    self.lastSequence = 0;
    self.messagesController?.abort();
    self.olderController?.abort();
    self.sendController?.abort();
    self.sendController = null;
    self.hasOlder = false;
    self.loadingOlder = false;
    self.olderError = null;
    self.draft = "";
    self.contextQnaId = null;
    const closed = next ?? previous;
    self.closedNotice = closedNotice(previousStatus, closed);
    self.state = "closed";
    self.config.onEvent?.({ type: "consultation-closed", consultationId: previous.id });
  } else if (self.state === "waiting" || self.state === "connected") {
    self.state = "categories";
  }

  render(self);
  self.renderFooter();
}

/**
 * 빠진 메시지를 받아 온다.
 *
 * 실시간으로 받은 순번이 내가 아는 것보다 2 이상 앞서면 중간이 비었다는 뜻이다.
 * 그때도 이 경로로 메운다(PRD 15.6).
 */
export async function requestConsultation(self: HospitalChatbot): Promise<void> {
  const request = self.config.requestConsultation;
  if (!request || self.consultationPending) return;

  // 답변을 보다가 눌렀다면 그 질문이 상담의 출발점이다.
  if (self.selectedQnaId !== null) self.contextQnaId = self.selectedQnaId;

  self.consultationPending = true;
  self.consultationIntent = "request";
  self.consultationError = null;
  // 종료 화면에서 누른 재시도도 버튼 상태가 즉시 바뀌어야 한다.
  render(self);
  if (self.body) self.body.scrollTop = self.body.scrollHeight;
  self.renderFooter();

  self.actionController?.abort();
  const controller = new AbortController();
  self.actionController = controller;

  try {
    const consultation = await request({ contextQnaId: self.contextQnaId, signal: controller.signal });
    if (controller.signal.aborted || self.actionController !== controller) return;
    self.config.onEvent?.({ type: "consultation-requested", consultationId: consultation.id });
    applyConsultation(self, consultation);
  } catch (error) {
    if (controller.signal.aborted) return;
    const message = error instanceof Error && error.message ? error.message : "상담원 연결을 요청하지 못했습니다.";
    self.consultationError = message;
    self.config.onEvent?.({ type: "error", message });
    // 운영시간이 막 끝났을 수도 있으니 서버 상태를 다시 읽어 안내를 맞춘다.
    void syncConsultation(self);
    render(self);
  } finally {
    if (self.actionController === controller) {
      self.actionController = null;
      self.consultationPending = false;
      self.consultationIntent = null;
      /*
       * 요청이 받아들여지면 대화 화면이 pending인 채로 먼저 그려진다. 여기서 다시 그리지
       * 않으면 "요청 취소" 버튼이 다음 폴링까지 잠긴 채 남는다. 푸터만 그리는 것으로는
       * 입력 dock이 바뀌지 않는다.
       */
      render(self);
      self.renderFooter();
    }
  }
}

/**
 * 대기 중 취소와 상담 중 종료를 한 경로로 처리한다.
 * 어느 쪽이든 서버가 최종 상태를 돌려주고, 사유 코드는 서버가 남긴다.
 */
export async function closeConsultation(self: HospitalChatbot, intent: "cancel" | "end"): Promise<void> {
  const close = intent === "cancel" ? self.config.cancelConsultation : self.config.endConsultation;
  const consultation = self.consultation;
  if (!close || !consultation || self.consultationPending) return;

  self.consultationPending = true;
  self.consultationIntent = intent;
  self.consultationError = null;
  render(self);

  self.actionController?.abort();
  const controller = new AbortController();
  self.actionController = controller;

  try {
    const next = await close({ consultationId: consultation.id, signal: controller.signal });
    if (controller.signal.aborted || self.actionController !== controller || self.consultation?.id !== consultation.id)
      return;
    self.config.onEvent?.({
      type: intent === "cancel" ? "consultation-canceled" : "consultation-ended",
      consultationId: consultation.id,
    });
    applyConsultation(self, next);
  } catch (error) {
    if (controller.signal.aborted) return;
    const fallback = intent === "cancel" ? "상담 요청을 취소하지 못했습니다." : "상담을 종료하지 못했습니다.";
    const message = error instanceof Error && error.message ? error.message : fallback;
    self.consultationError = message;
    self.config.onEvent?.({ type: "error", message });
    // 누르기 직전에 상담원이 연결했거나 먼저 종료했을 수 있다. 서버 상태를 다시 읽어 화면을 맞춘다.
    void syncConsultation(self);
    render(self);
  } finally {
    if (self.actionController === controller) {
      self.actionController = null;
      self.consultationPending = false;
      self.consultationIntent = null;
      render(self);
      self.renderFooter();
    }
  }
}
