import type { HospitalChatbot } from "./chatbot";
import { closeConsultation, requestConsultation } from "./consultation";
import { retryPending, sendMessage } from "./messaging";
import { elapsedSeconds, formatDuration, formatMessageTime, isActiveConsultation, MAX_MESSAGE_LENGTH } from "./format";
import type { HospitalChatbotQna } from "./types";

/**
 * 화면을 그리는 함수들.
 *
 * 인스턴스 상태를 그대로 읽어야 해서 클래스를 인자로 받는다. 클래스에 다 두면
 * 파일 하나가 1,400줄을 넘어 읽기 어려웠다.
 */

export function render(self: HospitalChatbot): void {
  if (!self.body) return;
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
    return;
  }

  if (self.state === "closed") {
    renderClosed(self);
    return;
  }

  if (self.state === "categories") {
    renderCategories(self);
    return;
  }

  if (self.state === "answer") {
    const selected = self.qnas.find((item) => item.id === self.selectedQnaId);
    if (!selected) {
      self.state = "categories";
      render(self);
      return;
    }

    const question = element(self, "p", "answer-question");
    question.textContent = selected.question;
    const answer = element(self, "p", "answer");
    answer.textContent = selected.answer;
    const back = element(self, "button", "back") as HTMLButtonElement;
    back.type = "button";
    back.textContent = "다른 질문 보기";
    back.addEventListener("click", () => {
      self.selectedQnaId = null;
      // 보고 있던 분류로 돌아간다. 처음으로 튕기면 다시 찾아 들어가야 한다.
      self.state = self.selectedCategory === null ? "categories" : "questions";
      render(self);
    });
    const actions = element(self, "div", "actions");
    actions.append(back);
    appendConnectAction(self, actions);
    self.body.append(question, answer, actions);
    appendConnectHint(self);
    return;
  }

  appendConsultationError(self);

  // 여기는 2depth. 고른 분류의 질문만 보여준다.
  const category = self.selectedCategory;
  const items = category === null ? [] : grouped(self).get(category);

  if (category === null || items === undefined || items.length === 0) {
    // 분류가 사라졌거나 비었으면 1depth로 되돌린다.
    self.selectedCategory = null;
    self.state = "categories";
    render(self);
    return;
  }

  self.body.append(backRow(self, category));

  const list = element(self, "div", "questions");
  items.forEach((qna) => {
    const button = element(self, "button", "question") as HTMLButtonElement;
    button.type = "button";
    button.textContent = qna.question;
    button.addEventListener("click", () => {
      self.selectedQnaId = qna.id;
      self.state = "answer";
      self.config.onEvent?.({ type: "question-selected", qnaId: qna.id });
      render(self);
    });
    list.append(button);
  });
  self.body.append(list);

  const actions = element(self, "div", "actions connect-row");
  appendConnectAction(self, actions);
  if (actions.childElementCount > 0) self.body.append(actions);
  appendConnectHint(self);
}

/** 1depth. 분류만 보여주고 고르면 질문 목록으로 들어간다. */
export function renderCategories(self: HospitalChatbot): void {
  if (!self.body) return;

  appendConsultationError(self);

  const intro = element(self, "p", "intro");
  intro.textContent = self.config.greeting ?? "안녕하세요. 궁금한 항목을 선택하면 바로 안내해 드릴게요.";
  self.body.append(intro);

  const groups = grouped(self);

  if (groups.size === 0) {
    const empty = element(self, "p", "empty");
    empty.textContent = "현재 등록된 질문이 없습니다.";
    self.body.append(empty);

    // 볼 질문이 없을수록 사람에게 연결할 길이 필요하다(PRD SDK-S02 Empty State).
    const emptyActions = element(self, "div", "actions connect-row");
    appendConnectAction(self, emptyActions);
    if (emptyActions.childElementCount > 0) self.body.append(emptyActions);
    appendConnectHint(self);
    return;
  }

  const heading = element(self, "h3", "section-title");
  heading.textContent = "무엇을 도와드릴까요?";
  self.body.append(heading);

  const list = element(self, "div", "questions");
  groups.forEach((items, category) => {
    const button = element(self, "button", "question category") as HTMLButtonElement;
    button.type = "button";

    const label = element(self, "span", "category-label");
    label.textContent = category;
    const count = element(self, "span", "category-count");
    count.textContent = `${items.length}`;
    button.append(label, count);

    button.addEventListener("click", () => {
      self.selectedCategory = category;
      self.state = "questions";
      render(self);
    });
    list.append(button);
  });
  self.body.append(list);

  const actions = element(self, "div", "actions connect-row");
  appendConnectAction(self, actions);
  if (actions.childElementCount > 0) self.body.append(actions);
  appendConnectHint(self);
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
 * 분류별로 묶는다. Q&A는 이미 sort_order로 정렬되어 있으므로
 * 삽입 순서가 곧 표시 순서가 된다.
 */
export function grouped(self: HospitalChatbot): Map<string, HospitalChatbotQna[]> {
  const groups = new Map<string, HospitalChatbotQna[]>();

  for (const qna of self.qnas) {
    // 소분류에 속하면 "대분류 > 소분류"로 묶는다. 폴더가 없으면 기타로 모은다.
    const label = folderLabel(qna);
    const group = groups.get(label);
    if (group) group.push(qna);
    else groups.set(label, [qna]);
  }

  return groups;
}

/**
 * 목록에 보여줄 폴더 이름. 소분류는 상위를 함께 적어 어디 아래인지 드러낸다.
 *
 * 상위 이름은 서버가 준 값을 쓴다. 다른 Q&A에서 유추하면 상위에 직접 달린
 * 질문이 없을 때 계층이 사라진다.
 */
function folderLabel(qna: HospitalChatbotQna): string {
  const own = qna.folder_name?.trim() || qna.category?.trim() || "";
  if (own === "") return "기타";

  const parent = qna.parent_folder_name?.trim();

  return parent ? `${parent} > ${own}` : own;
}

/** 2depth 상단의 현재 분류 표시와 되돌아가기. */
export function backRow(self: HospitalChatbot, category: string): HTMLElement {
  const row = element(self, "div", "crumb");

  const back = element(self, "button", "crumb-back") as HTMLButtonElement;
  back.type = "button";
  back.setAttribute("aria-label", "분류 목록으로 돌아가기");
  back.textContent = "\u2039";
  back.addEventListener("click", () => {
    self.selectedCategory = null;
    self.state = "categories";
    render(self);
  });

  const title = element(self, "span", "crumb-title");
  title.textContent = category;

  row.append(back, title);
  return row;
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
  connect.disabled = self.consultationPending || self.availability?.is_available !== true;
  connect.textContent = self.consultationPending ? "연결 요청 중..." : "상담원 연결";
  connect.addEventListener("click", () => void requestConsultation(self));
  container.append(connect);
}

/** 버튼이 잠겨 있으면 왜 잠겼는지 알려준다. */
export function appendConnectHint(self: HospitalChatbot): void {
  if (!self.body || !self.config.requestConsultation) return;
  if (self.consultation && isActiveConsultation(self.consultation)) return;
  if (self.availability?.is_available === true) return;

  const hint = element(self, "p", "composer-hint");
  hint.textContent = self.availability
    ? (self.availability.message ?? "지금은 상담원 연결 시간이 아닙니다.")
    : "상담 가능 시간을 확인하고 있습니다.";
  self.body.append(hint);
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

  const notice = element(self, "p", "notice");
  if (waiting) {
    notice.append(text(self, "상담원을 연결하고 있습니다. 잠시만 기다려 주세요."));
    const dots = element(self, "span", "waiting-dots");
    dots.innerHTML = "<i></i><i></i><i></i>";
    notice.append(dots);
  } else {
    const name = consultation.assigned_staff_name;
    notice.append(text(self, name ? `${name} 상담원과 연결되었습니다.` : "상담원과 연결되었습니다."));
  }
  self.body.append(notice);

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

  // 무엇을 묻다가 사람을 불렀는지는 대기 중에도 보여야 한다.
  appendQnaContext(self);

  // 연결 후에는 대화가 본문의 주인공이다. 입력 영역은 renderComposer가 패널 바닥에 그린다.
  if (!waiting) {
    appendConversation(self);
    // 새 메시지가 보이도록 아래로 붙인다.
    self.body.scrollTop = self.body.scrollHeight;
  }
}

/**
 * 입력 영역을 패널 바닥에 그린다.
 *
 * body 안에 두면 메시지와 함께 스크롤되어 대화가 길어질수록 위로 밀린다.
 * 상담 중이 아닐 때는 비워 두고, 비면 CSS가 영역째 감춘다.
 */
export function renderComposer(self: HospitalChatbot): void {
  const dock = self.composerDock;
  if (!dock) return;

  dock.replaceChildren();

  const consultation = self.consultation;
  if (!consultation || (self.state !== "waiting" && self.state !== "connected")) return;

  const waiting = consultation.status === "WAITING";
  const canSend = !waiting && Boolean(self.config.sendMessage);

  const composer = element(self, "div", "composer");
  const input = document.createElement("input");
  input.type = "text";
  input.disabled = !canSend;
  input.value = self.draft;
  input.maxLength = MAX_MESSAGE_LENGTH;
  input.placeholder = waiting
    ? "상담원이 연결되면 입력할 수 있습니다."
    : canSend
      ? "메시지를 입력하세요."
      : "메시지를 보낼 수 없습니다.";
  input.setAttribute("aria-label", "상담 메시지 입력");
  // 매 글자마다 다시 그리면 포커스가 날아간다. 값만 들고 있는다.
  input.addEventListener("input", () => {
    self.draft = input.value;
    updateSendState(self);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    void sendMessage(self);
  });
  composer.append(input);

  if (canSend) {
    const send = element(self, "button", "send") as HTMLButtonElement;
    send.type = "button";
    send.dataset.role = "send";
    send.textContent = "전송";
    send.disabled = self.draft.trim() === "";
    send.addEventListener("click", () => void sendMessage(self));
    composer.append(send);
  }

  dock.append(composer);

  // 끝내기 버튼을 입력 줄에 같이 두면 340px 패널에서 입력칸이 손가락만 해진다.
  // 안내 문구 줄로 내려 보내 입력칸이 줄 전체를 쓰게 한다.
  const foot = element(self, "div", "composer-foot");

  const hint = element(self, "p", "composer-hint");
  hint.textContent = waiting ? "창을 닫아도 요청은 유지됩니다." : "창을 닫아도 상담은 유지됩니다.";
  foot.append(hint);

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
    close.textContent = closing
      ? waiting
        ? "취소 중..."
        : "종료 중..."
      : waiting
        ? "요청 취소"
        : "상담 종료";
    close.addEventListener("click", () => void closeConsultation(self, intent));
    foot.append(close);
  }

  dock.append(foot);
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
    self.selectedCategory = null;
    // 목록에서 바로 다시 연결하면 지난 상담 때 보던 질문이 새 상담의 맥락으로 붙는다. 여기서 끊는다.
    self.selectedQnaId = null;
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
      retry.textContent = "전송 실패 · 다시 쓰기";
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
  if (send) send.disabled = self.draft.trim() === "";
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
    consultation.status === "WAITING"
      ? `대기 시간 ${formatDuration(seconds)}`
      : `상담 시간 ${formatDuration(seconds)}`;
}

export function element(self: HospitalChatbot, tag: string, className: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  return element;
}

export function text(self: HospitalChatbot, content: string): Text {
  return document.createTextNode(content);
}
