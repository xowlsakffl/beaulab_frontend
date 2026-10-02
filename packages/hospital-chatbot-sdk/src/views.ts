import type { HospitalChatbot } from "./chatbot";
import { closeConsultation, requestConsultation } from "./consultation";
import { loadOlderMessages, retryPending, sendMessage } from "./messaging";
import { elapsedSeconds, formatDuration, formatMessageTime, isActiveConsultation, MAX_MESSAGE_LENGTH } from "./format";

/**
 * 화면을 그리는 함수들.
 *
 * 인스턴스 상태를 그대로 읽어야 해서 클래스를 인자로 받는다. 클래스에 다 두면
 * 파일 하나가 1,400줄을 넘어 읽기 어려웠다.
 */

export function render(self: HospitalChatbot): void {
  if (!self.body) return;
  const previousTop = self.body.scrollTop;
  const followBottom = self.body.scrollHeight - previousTop - self.body.clientHeight < 48;
  self.body.replaceChildren();
  renderComposer(self);

  if (self.state === "loading") {
    const center = element(self, "div", "center");
    center.append(element(self, "span", "spinner"), text(self, "Q&A를 불러오는 중입니다."));
    self.body.append(center);
    return;
  }

  if (self.state === "error") {
    const center = element(self, "div", "center");
    center.append(text(self, `${self.errorMessage ?? "Q&A를 불러오지 못했습니다."}\n잠시 후 다시 시도해 주세요.`));
    const retry = element(self, "button", "connect-cta") as HTMLButtonElement;
    retry.type = "button";
    retry.textContent = "다시 시도";
    retry.addEventListener("click", () => void self.loadQnas());
    center.append(retry);
    self.body.append(center);
    return;
  }

  if (self.state === "waiting" || self.state === "connected") {
    renderConsultation(self);
    self.body.scrollTop = followBottom && !self.loadingOlder ? self.body.scrollHeight : previousTop;
    return;
  }

  if (self.state === "closed") {
    renderClosed(self);
    return;
  }

  renderQnaConversation(self);
}

function renderQnaConversation(self: HospitalChatbot): void {
  if (!self.body) return;
  appendConsultationError(self);
  appendQnaTranscript(self);

  if (self.consultationPending && self.consultationIntent === "request") {
    appendConnectionRequest(self, true);
    return;
  }

  const children = self.qnas.filter((item) => (item.parent_id ?? null) === self.qnaParentId);
  const list = element(self, "div", "questions");
  list.setAttribute("aria-label", "다음 질문 선택");
  for (const qna of children) {
    const button = element(self, "button", "question") as HTMLButtonElement;
    button.type = "button";
    button.textContent = qna.question;
    button.addEventListener("click", () => {
      self.selectedQnaId = qna.id;
      self.qnaParentId = qna.id;
      self.qnaTranscript.push({ id: qna.id, question: qna.question, answer: qna.answer });
      self.state = "answer";
      self.config.onEvent?.({ type: "question-selected", qnaId: qna.id });
      render(self);
      self.body?.querySelector<HTMLButtonElement>(".questions button, .actions button")?.focus({ preventScroll: true });
      if (self.body) self.body.scrollTop = self.body.scrollHeight;
    });
    list.append(button);
  }
  if (children.length) self.body.append(list);
  else if (!self.qnaTranscript.length) {
    const empty = element(self, "p", "empty");
    empty.textContent = "현재 등록된 질문이 없습니다.";
    self.body.append(empty);
  }

  const actions = element(self, "div", "actions connect-row");
  if (self.qnaParentId !== null) {
    const back = element(self, "button", "qna-back") as HTMLButtonElement;
    back.type = "button";
    back.textContent = "처음 질문으로";
    back.addEventListener("click", () => {
      self.qnaParentId = null;
      render(self);
      self.body?.querySelector<HTMLButtonElement>(".questions button")?.focus({ preventScroll: true });
      if (self.body) self.body.scrollTop = self.body.scrollHeight;
    });
    actions.append(back);
  }
  appendConnectAction(self, actions);
  if (actions.childElementCount) self.body.append(actions);
}

function appendQnaTranscript(self: HospitalChatbot): void {
  if (!self.body) return;
  const log = element(self, "div", "log");
  const intro = element(self, "p", "bubble theirs bubble-text");
  intro.dataset.chatbotWelcome = "true";
  intro.textContent =
    self.availability?.welcome_message ??
    self.config.greeting ??
    "안녕하세요. 궁금한 항목을 선택하면 바로 안내해 드릴게요.";
  log.append(intro);

  for (const selected of self.qnaTranscript) {
    const question = element(self, "p", "bubble mine bubble-text");
    question.textContent = selected.question;
    log.append(question);
    if (selected.answer.trim()) {
      const answer = element(self, "p", "bubble theirs bubble-text");
      answer.textContent = selected.answer;
      log.append(answer);
    }
  }
  self.body.append(log);
}

/**
 * 연결 요청이 실패하면 활성 상담이 없어 Q&A 화면으로 돌아온다.
 * 여기서 안내하지 않으면 사용자는 버튼을 눌렀는데 아무 일도 없었다고 느낀다.
 */
export function appendConsultationError(self: HospitalChatbot): void {
  if (!self.body || !self.consultationError) return;

  const error = element(self, "p", "alert");
  error.setAttribute("role", "alert");
  error.textContent = self.consultationError;
  self.body.append(error);
}

/**
 * `상담원 연결` 버튼을 붙인다.
 *
 * 요청 어댑터가 없으면(Q&A 전용 구성) 아무것도 붙이지 않는다.
 * 진행 중인 상담이 있으면 그 화면이 따로 뜨므로 여기서는 필요 없다.
 */
export function appendConnectAction(self: HospitalChatbot, container: HTMLElement): void {
  if (!self.config.requestConsultation) return;
  if (self.consultation && isActiveConsultation(self.consultation)) return;

  const connect = element(self, "button", "connect-cta") as HTMLButtonElement;
  connect.type = "button";
  connect.dataset.role = "connect";
  connect.disabled = self.consultationPending || self.availability?.is_available !== true;
  connect.textContent = self.consultationPending ? "연결 요청 중..." : "상담원 연결";
  connect.addEventListener("click", () => void requestConsultation(self));
  container.append(connect);
}

export function updateConnectState(self: HospitalChatbot): void {
  self.body?.querySelectorAll<HTMLButtonElement>('[data-role="connect"]').forEach((button) => {
    button.disabled = self.consultationPending || self.availability?.is_available !== true;
  });
}

/**
 * 대기·연결 화면.
 *
 * 메시지 송수신은 Phase 4에서 붙는다. 지금은 입력창을 보여 주되 비활성으로 둔다(PRD D-06).
 */
export function renderConsultation(self: HospitalChatbot): void {
  if (!self.body) return;

  const consultation = self.consultation;
  if (!consultation) {
    self.state = "questions";
    render(self);
    return;
  }

  const waiting = consultation.status === "WAITING";

  if (self.qnaTranscript.length) appendQnaTranscript(self);
  else appendQnaContext(self);
  appendConnectionRequest(self, waiting);

  if (!waiting) {
    const notice = element(self, "p", "consultation-status");
    const name = consultation.assigned_staff_name;
    notice.append(text(self, name ? `${name} 상담원과 연결되었습니다.` : "상담원과 연결되었습니다."));
    self.body.append(notice);
  }

  const elapsed = element(self, "p", "elapsed");
  elapsed.dataset.role = "elapsed";
  self.body.append(elapsed);
  renderElapsed(self);

  if (self.consultationError) {
    const error = element(self, "p", "empty");
    error.setAttribute("role", "alert");
    error.textContent = self.consultationError;
    self.body.append(error);
  }

  // 연결 후에는 대화가 본문의 주인공이다. 입력 영역은 renderComposer가 패널 바닥에 그린다.
  if (!waiting) {
    appendConversation(self);
  }
}

function appendConnectionRequest(self: HospitalChatbot, waiting: boolean): void {
  if (!self.body) return;
  const log = element(self, "div", "log connection-request");
  const request = element(self, "p", "bubble mine bubble-text");
  request.textContent = "상담원 연결";
  log.append(request);
  if (waiting) {
    const status = element(self, "div", "bubble theirs connection-waiting");
    status.setAttribute("role", "status");
    status.append(text(self, self.consultation ? "상담원을 기다리고 있어요." : "상담 연결을 요청하고 있어요."));
    const dots = element(self, "span", "waiting-dots");
    dots.setAttribute("aria-hidden", "true");
    dots.innerHTML = "<i></i><i></i><i></i>";
    status.append(dots);
    log.append(status);
  }
  self.body.append(log);
}

/**
 * 입력 영역을 패널 바닥에 그린다.
 *
 * body 안에 두면 메시지와 함께 스크롤되어 대화가 길어질수록 위로 밀린다.
 * 상담 중이 아닐 때는 비워 두고, 비면 CSS가 영역째 감춘다.
 */
export function renderComposer(self: HospitalChatbot): void {
  renderConsultationActions(self);
  const dock = self.composerDock;
  if (!dock) return;

  const consultation = self.consultation;
  if (!consultation || (self.state !== "waiting" && self.state !== "connected")) {
    dock.replaceChildren();
    return;
  }

  const waiting = consultation.status === "WAITING";
  const canSend = !waiting && Boolean(self.config.sendMessage);

  // 메시지 갱신 중에도 입력창과 한글 조합·커서 위치를 유지한다.
  let composer = dock.querySelector<HTMLElement>(".composer");
  let input = composer?.querySelector<HTMLInputElement>("input");
  if (!composer || !input) {
    composer = element(self, "div", "composer");
    input = document.createElement("input");
    const field = input;
    field.addEventListener("input", () => {
      self.draft = field.value;
      updateSendState(self);
    });
    field.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      void sendMessage(self);
    });
    composer.append(input);
    dock.replaceChildren(composer);
  }
  input.type = "text";
  input.disabled = !canSend;
  if (input.value !== self.draft) input.value = self.draft;
  input.maxLength = MAX_MESSAGE_LENGTH;
  input.placeholder = waiting
    ? "상담원이 연결되면 입력할 수 있습니다."
    : canSend
      ? "메시지를 입력하세요."
      : "메시지를 보낼 수 없습니다.";
  input.setAttribute("aria-label", "상담 메시지 입력");
  const existingSend = composer.querySelector<HTMLButtonElement>('[data-role="send"]');
  if (!canSend) existingSend?.remove();
  if (canSend && !existingSend) {
    const send = element(self, "button", "send") as HTMLButtonElement;
    send.type = "button";
    send.dataset.role = "send";
    send.textContent = "전송";
    send.disabled = self.draft.trim() === "" || self.sendController !== null;
    send.addEventListener("click", () => void sendMessage(self));
    composer.append(send);
  }

  updateSendState(self);
}

function renderConsultationActions(self: HospitalChatbot): void {
  const actions = self.panel?.querySelector(".consultation-actions");
  if (!actions) return;
  actions.replaceChildren();
  const consultation = self.consultation;
  if (!consultation || !isActiveConsultation(consultation)) return;
  const waiting = consultation.status === "WAITING";

  // 대기 중에는 요청 취소, 연결 후에는 상담 종료. 서버에 남는 사유도 서로 다르다.
  const intent = waiting ? "cancel" : "end";
  const adapter = waiting ? self.config.cancelConsultation : self.config.endConsultation;

  if (adapter) {
    const close = element(self, "button", "cancel") as HTMLButtonElement;
    close.type = "button";
    close.disabled = self.consultationPending;
    // 연결을 요청하는 동안에도 이 버튼은 잠긴다. 그때 "취소 중..."이라고 쓰면
    // 누르지도 않은 취소가 돌아가는 것처럼 보인다. 끝내기를 누른 경우에만 바꾼다.
    const closing = self.consultationIntent === "cancel" || self.consultationIntent === "end";
    close.textContent = closing ? (waiting ? "취소 중..." : "종료 중...") : waiting ? "요청 취소" : "상담 종료";
    close.addEventListener("click", () => void closeConsultation(self, intent));
    actions.append(close);
  }
}

/**
 * 상담이 끝났음을 알리는 화면.
 *
 * 여기서 바로 새 상담을 요청할 수 있다. 종료된 상담은 다시 열 수 없으므로
 * 재시도는 항상 새 세션을 만든다(PRD 11.4-4).
 */
export function renderClosed(self: HospitalChatbot): void {
  if (!self.body) return;

  const notice = element(self, "p", "notice");
  notice.setAttribute("role", "status");
  notice.textContent = self.closedNotice ?? "상담이 종료되었습니다.";
  self.body.append(notice);

  // 재시도가 실패하면(운영시간 종료 등) 이 화면에 그대로 머물므로 사유를 여기서 보여준다.
  if (self.consultationError) {
    const error = element(self, "p", "alert");
    error.setAttribute("role", "alert");
    error.textContent = self.consultationError;
    self.body.append(error);
  }

  // 여기서는 질문 목록으로만 보낸다. 새 상담은 거기 있는 `상담원 연결`로 시작한다.
  const back = element(self, "button", "connect-cta") as HTMLButtonElement;
  back.type = "button";
  back.textContent = "질문 목록으로 이동";
  back.addEventListener("click", () => {
    self.closedNotice = null;
    self.consultationError = null;
    // 목록에서 바로 다시 연결하면 지난 상담 때 보던 질문이 새 상담의 맥락으로 붙는다. 여기서 끊는다.
    self.selectedQnaId = null;
    self.qnaParentId = null;
    self.qnaTranscript = [];
    self.state = "categories";
    render(self);
    self.renderFooter();
  });

  const actions = element(self, "div", "actions");
  actions.append(back);
  self.body.append(actions);
}

/** 주고받은 메시지와 아직 전송 중인 내 메시지를 함께 그린다. */
export function appendConversation(self: HospitalChatbot): void {
  if (!self.body) return;

  const log = element(self, "div", "log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  if (self.hasOlder) {
    const older = element(self, "button", "back") as HTMLButtonElement;
    older.type = "button";
    older.textContent = self.loadingOlder ? "불러오는 중..." : "이전 대화 불러오기";
    older.disabled = self.loadingOlder;
    older.addEventListener("click", () => void loadOlderMessages(self));
    log.append(older);
  }
  if (self.olderError) {
    const error = element(self, "p", "alert");
    error.setAttribute("role", "alert");
    error.textContent = self.olderError;
    log.append(error);
  }

  if (self.messages.length === 0 && self.pendingMessages.length === 0) {
    const empty = element(self, "p", "log-empty");
    empty.textContent = "대화를 시작해 보세요.";
    log.append(empty);
  }

  self.messages.forEach((message) => {
    const mine = message.sender_type === "HOSPITAL_USER";
    const bubble = element(self, "div", mine ? "bubble mine" : "bubble theirs");

    if (!mine && message.sender_name !== null) {
      const name = element(self, "span", "bubble-name");
      name.textContent = message.sender_name;
      bubble.append(name);
    }

    const text = element(self, "p", "bubble-text");
    text.textContent = message.content;
    bubble.append(text);

    const time = element(self, "span", "bubble-time");
    time.textContent = formatMessageTime(message.created_at);
    bubble.append(time);

    log.append(bubble);
  });

  self.pendingMessages.forEach((pending) => {
    const bubble = element(self, "div", pending.failed ? "bubble mine failed" : "bubble mine pending");

    const text = element(self, "p", "bubble-text");
    text.textContent = pending.content;
    bubble.append(text);

    if (pending.failed) {
      const retry = element(self, "button", "bubble-retry") as HTMLButtonElement;
      retry.type = "button";
      retry.textContent = "전송 실패 · 다시 보내기";
      retry.addEventListener("click", () => retryPending(self, pending.clientMessageId));
      bubble.append(retry);
    } else {
      const time = element(self, "span", "bubble-time");
      time.textContent = "보내는 중";
      bubble.append(time);
    }

    log.append(bubble);
  });

  self.body.append(log);
}

/**
 * 상담을 요청하기 직전에 보던 질문과 답변을 대화 맨 위에 남긴다.
 *
 * 사용자는 무엇을 묻다가 사람을 불렀는지 기억하고, 상담원은 그 맥락을 안 상태로 시작한다.
 */
export function appendQnaContext(self: HospitalChatbot): void {
  if (!self.body) return;

  const context = contextQna(self);
  if (!context) return;

  const card = element(self, "div", "qna-context");

  const label = element(self, "span", "qna-context-label");
  label.textContent = "이 질문을 보다가 상담을 요청했습니다";
  card.append(label);

  const question = element(self, "p", "qna-context-question");
  question.textContent = context.question;
  card.append(question);

  if (context.answer) {
    const answer = element(self, "p", "qna-context-answer");
    answer.textContent = context.answer;
    card.append(answer);
  }

  self.body.append(card);
}

/**
 * 맥락 질문을 고른다.
 *
 * 서버가 상담에 붙여 준 사본이 정본이다. 그것만이 새로고침을 견디고,
 * Q&A가 그 뒤 고쳐져도 요청 당시 글을 그대로 보여 준다.
 * 로컬 선택은 응답이 오기 전 잠깐과 예전 서버를 위한 받침이다.
 */
function contextQna(self: HospitalChatbot): { question: string; answer: string | null } | null {
  const fromServer = self.consultation?.context_qna;
  if (fromServer && fromServer.question.trim() !== "") return fromServer;

  if (self.contextQnaId === null) return null;

  const qna = self.qnas.find((item) => item.id === self.contextQnaId);
  return qna ? { question: qna.question, answer: qna.answer } : null;
}

/** 전송 버튼만 켜고 끈다. 입력할 때마다 전체를 다시 그리지 않기 위해서다. */
export function updateSendState(self: HospitalChatbot): void {
  const send = self.composerDock?.querySelector<HTMLButtonElement>('[data-role="send"]');
  if (send) send.disabled = self.draft.trim() === "" || self.sendController !== null;
}

/** 경과 시간만 갈아 끼운다. 매초 전체를 다시 그리면 포커스가 날아간다. */
export function renderElapsed(self: HospitalChatbot): void {
  const target = self.body?.querySelector<HTMLElement>('[data-role="elapsed"]');
  const consultation = self.consultation;
  if (!target || !consultation) return;

  const since = consultation.status === "WAITING" ? consultation.requested_at : consultation.connected_at;
  const seconds = elapsedSeconds(since);

  if (seconds === null) {
    target.textContent = "";
    return;
  }

  target.textContent =
    consultation.status === "WAITING" ? `대기 시간 ${formatDuration(seconds)}` : `상담 시간 ${formatDuration(seconds)}`;
}

export function element(self: HospitalChatbot, tag: string, className: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  return element;
}

export function text(self: HospitalChatbot, content: string): Text {
  return document.createTextNode(content);
}
