import { afterEach, describe, expect, it } from "vitest";

import {
  createHospitalChatbot,
  formatMessageTime,
  MAX_MESSAGE_LENGTH,
  type HospitalChatbotAvailability,
  type HospitalChatbotConsultation,
  type HospitalChatbotInstance,
  type HospitalChatbotMessage,
  type HospitalChatbotQna,
} from "../src/index";

const QNAS: HospitalChatbotQna[] = [
  {
    id: 1,
    folder_id: 10,
    parent_folder_id: null,
    folder_name: "병의원회원",
    parent_folder_name: null,
    parent_folder_name: null,
    category: "병의원회원",
    question: "가입은?",
    answer: "가입 답변",
    sort_order: 1,
  },
];

const OPEN: HospitalChatbotAvailability = {
  timezone: "Asia/Seoul",
  checked_at: "2026-09-24T10:00:00+09:00",
  is_available: true,
  reason: "OPEN",
  message: null,
  next_open_at: null,
};

function connected(): HospitalChatbotConsultation {
  return {
    id: 7,
    status: "CONNECTED",
    requested_at: "2026-09-24T10:00:00+09:00",
    connected_at: "2026-09-24T10:01:00+09:00",
    ended_at: null,
    canceled_at: null,
    close_reason: null,
    assigned_staff_name: "김상담",
    last_message_sequence: 0,
  };
}

function waiting(): HospitalChatbotConsultation {
  return { ...connected(), status: "WAITING", connected_at: null, assigned_staff_name: null };
}

function message(overrides: Partial<HospitalChatbotMessage> = {}): HospitalChatbotMessage {
  return {
    id: 1,
    consultation_id: 7,
    sequence: 1,
    sender_type: "AGENT",
    sender_name: "김상담",
    client_message_id: null,
    message_type: "TEXT",
    content: "무엇을 도와드릴까요?",
    created_at: "2026-09-24T10:01:10+09:00",
    ...overrides,
  };
}

function shadow(): ShadowRoot {
  const host = document.querySelector("[data-beaulab-hospital-chatbot]");
  if (!host?.shadowRoot) throw new Error("SDK host is not mounted");
  return host.shadowRoot;
}

function bubbles(): string[] {
  return [...shadow().querySelectorAll('[role="log"] .bubble-text')].map((node) => node.textContent ?? "");
}

function input(): HTMLInputElement {
  const found = shadow().querySelector<HTMLInputElement>(".composer input");
  if (!found) throw new Error("입력창을 찾지 못했다");
  return found;
}

function sendButton(): HTMLButtonElement {
  const found = shadow().querySelector<HTMLButtonElement>('[data-role="send"]');
  if (!found) throw new Error("전송 버튼을 찾지 못했다");
  return found;
}

async function flush(times = 8): Promise<void> {
  for (let tick = 0; tick < times; tick++) await Promise.resolve();
}

async function type(value: string): Promise<void> {
  const field = input();
  field.value = value;
  field.dispatchEvent(new Event("input"));
}

let instance: HospitalChatbotInstance | null = null;

afterEach(() => {
  instance?.destroy();
  instance = null;
});

type Harness = {
  chatbot: HospitalChatbotInstance;
  push: (message: HospitalChatbotMessage) => void;
  sent: string[];
  unsubscribed: () => number;
  loadCalls: () => (number | null)[];
};

async function mountConnected(
  overrides: Partial<Parameters<typeof createHospitalChatbot>[0]> = {},
  seed: HospitalChatbotMessage[] = [],
): Promise<Harness> {
  let push: (message: HospitalChatbotMessage) => void = () => {};
  let unsubscribeCount = 0;
  const sent: string[] = [];
  const loadCalls: (number | null)[] = [];
  const stored = [...seed];

  const chatbot = createHospitalChatbot({
    loadQnas: async () => QNAS,
    loadAvailability: async () => OPEN,
    loadActiveConsultation: async () => connected(),
    loadMessages: async ({ afterSequence }) => {
      loadCalls.push(afterSequence);
      const items = stored.filter((item) => afterSequence === null || item.sequence > afterSequence);
      return { items, lastSequence: items.length > 0 ? items[items.length - 1].sequence : (afterSequence ?? 0) };
    },
    sendMessage: async ({ content, clientMessageId }) => {
      sent.push(content);
      const next = message({
        id: 100 + stored.length,
        sequence: stored.length + 1,
        sender_type: "HOSPITAL_USER",
        sender_name: "홍길동",
        client_message_id: clientMessageId,
        content,
      });
      stored.push(next);
      return next;
    },
    subscribeConsultation: ({ onMessage }) => {
      push = onMessage;
      return () => {
        unsubscribeCount += 1;
      };
    },
    initiallyOpen: true,
    ...overrides,
  });

  chatbot.mount();
  await flush();
  instance = chatbot;

  return { chatbot, push: (m) => push(m), sent, unsubscribed: () => unsubscribeCount, loadCalls: () => loadCalls };
}

describe("상담 채팅", () => {
  it("운영시간 응답이 늦어도 연결 버튼 상태를 갱신한다", async () => {
    let resolve!: (value: HospitalChatbotAvailability) => void;
    await mountConnected({
      loadActiveConsultation: async () => null,
      requestConsultation: async () => waiting(),
      loadAvailability: () =>
        new Promise((done) => {
          resolve = done;
        }),
    });
    const button = shadow().querySelector<HTMLButtonElement>('[data-role="connect"]')!;
    expect(button.disabled).toBe(true);
    resolve(OPEN);
    await flush();
    expect(button.disabled).toBe(false);
    button.click();
    await flush();
    expect(shadow().textContent).toContain("상담원을 기다리고 있어요.");
  });

  it("수신 중에도 입력창과 포커스 및 선택 영역을 유지한다", async () => {
    const harness = await mountConnected();
    await type("작성 중인 문의");
    const field = input();
    field.focus();
    field.setSelectionRange(2, 4);
    field.dispatchEvent(new CompositionEvent("compositionstart"));
    harness.push(message());
    await flush();
    expect(input()).toBe(field);
    expect(shadow().activeElement).toBe(field);
    expect(field.value).toBe("작성 중인 문의");
    expect([field.selectionStart, field.selectionEnd]).toEqual([2, 4]);
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true }));
    expect(harness.sent).toEqual([]);
  });

  it("누락 메시지가 200개를 넘으면 마지막 페이지까지 복구한다", async () => {
    const cursors: (number | null)[] = [];
    const harness = await mountConnected({
      loadMessages: async ({ afterSequence }) => {
        cursors.push(afterSequence);
        const start = afterSequence === null ? 1 : afterSequence + 1;
        const end = afterSequence === null ? 1 : Math.min(start + 199, 452);
        const items = Array.from({ length: Math.max(0, end - start + 1) }, (_, i) =>
          message({ id: start + i, sequence: start + i, content: `대화 ${start + i}` }),
        );
        return { items, lastSequence: end };
      },
    });
    harness.push(message({ sequence: 452 }));
    await flush(20);
    expect(cursors).toEqual([null, 1, 201, 401]);
    expect(bubbles()).toHaveLength(452);
    expect(bubbles()).toContain("대화 452");
  });

  it("연결되면 기존 대화를 불러와 보여준다", async () => {
    await mountConnected({}, [message({ sequence: 1, content: "먼저 와 있던 메시지" })]);

    expect(bubbles()).toContain("먼저 와 있던 메시지");
    expect(input().disabled).toBe(false);
  });

  it("보낸 메시지를 먼저 그리고 서버 응답으로 갈아 끼운다", async () => {
    const harness = await mountConnected();

    await type("안녕하세요");
    sendButton().click();

    // 응답 전에도 내 말풍선이 보인다.
    expect(bubbles()).toContain("안녕하세요");

    await flush();

    expect(harness.sent).toEqual(["안녕하세요"]);
    // 낙관적 말풍선이 서버 메시지로 대체되어 중복되지 않는다.
    expect(bubbles().filter((text) => text === "안녕하세요")).toHaveLength(1);
    expect(input().value).toBe("");
  });

  it("저장 후 응답이 유실되어도 같은 ID로 재전송하고 말풍선은 하나만 남긴다", async () => {
    const ids: string[] = [];
    await mountConnected({
      sendMessage: async ({ clientMessageId, content }) => {
        ids.push(clientMessageId);
        if (ids.length === 1) throw new Error("응답 유실");
        return message({ content, client_message_id: clientMessageId, sender_type: "HOSPITAL_USER" });
      },
    });

    await type("실패할 메시지");
    sendButton().click();
    await flush();

    const retry = shadow().querySelector<HTMLButtonElement>(".bubble-retry");
    expect(retry?.textContent).toContain("전송 실패");

    retry?.click();
    await flush();
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe(ids[0]);
    expect(bubbles()).toEqual(["실패할 메시지"]);
    expect(shadow().querySelector(".bubble-retry")).toBeNull();
  });

  it("이전 대화를 별도 커서로 읽고 최신 메시지와 합친다", async () => {
    const cursors: (number | undefined)[] = [];
    await mountConnected({
      loadMessages: async ({ beforeSequence }) => {
        cursors.push(beforeSequence);
        return beforeSequence
          ? { items: [message({ sequence: 1, content: "처음 문의" })], lastSequence: 1, hasOlder: false }
          : { items: [message({ sequence: 201, content: "최근 답변" })], lastSequence: 201, hasOlder: true };
      },
    });
    const older = [...shadow().querySelectorAll("button")].find(
      (button) => button.textContent === "이전 대화 불러오기",
    );
    expect(older).toBeTruthy();
    older?.click();
    await flush();
    expect(cursors).toEqual([undefined, 201]);
    expect(bubbles()).toEqual(["처음 문의", "최근 답변"]);
    expect(shadow().textContent).not.toContain("이전 대화 불러오기");
  });

  it("테마는 SDK 호스트에만 적용한다", async () => {
    await mountConnected({ theme: { primary: "#123456", fontFamily: "sans-serif" } });
    const host = document.querySelector<HTMLElement>("[data-beaulab-hospital-chatbot]");
    expect(host?.style.getPropertyValue("--beaulab-primary")).toBe("#123456");
    expect(document.body.style.getPropertyValue("--beaulab-primary")).toBe("");
  });

  it("빈 메시지는 보내지 않는다", async () => {
    const harness = await mountConnected();

    expect(sendButton().disabled).toBe(true);

    await type("   ");
    expect(sendButton().disabled).toBe(true);

    sendButton().click();
    await flush();
    expect(harness.sent).toEqual([]);
  });

  it("실시간으로 받은 상대 메시지를 대화에 넣는다", async () => {
    const harness = await mountConnected();

    harness.push(message({ sequence: 1, content: "상담원이 보낸 말" }));
    await flush();

    expect(bubbles()).toContain("상담원이 보낸 말");
  });

  it("같은 메시지를 두 번 받아도 한 번만 남는다", async () => {
    const harness = await mountConnected();

    const duplicated = message({ sequence: 1, content: "중복 메시지" });
    harness.push(duplicated);
    harness.push(duplicated);
    await flush();

    expect(bubbles().filter((text) => text === "중복 메시지")).toHaveLength(1);
  });

  it("순번이 건너뛰면 빠진 구간을 다시 받아 온다", async () => {
    const harness = await mountConnected({}, [
      message({ sequence: 1, content: "하나" }),
      message({ sequence: 2, content: "둘" }),
      message({ sequence: 3, content: "셋" }),
    ]);

    // 처음 로딩에서 1~3을 이미 받았다. 5번이 오면 4번이 빈다.
    harness.push(message({ sequence: 5, content: "다섯" }));
    await flush();

    // 갭을 감지하면 말풍선을 바로 붙이지 않고 서버에서 다시 맞춘다.
    expect(bubbles()).not.toContain("다섯");
    expect(harness.loadCalls()).toContain(3);
  });

  it("상담이 끝나면 구독을 해제하고 대화를 비운다", async () => {
    let active: HospitalChatbotConsultation | null = connected();
    const harness = await mountConnected({ loadActiveConsultation: async () => active });

    harness.push(message({ sequence: 1, content: "종료 전 메시지" }));
    await flush();
    expect(bubbles()).toContain("종료 전 메시지");

    active = null;
    await (harness.chatbot as unknown as { syncConsultation: () => Promise<void> }).syncConsultation?.();
    await flush();

    expect(harness.unsubscribed()).toBe(1);
    expect(bubbles()).not.toContain("종료 전 메시지");
  });

  it("전송 어댑터가 없으면 입력창을 잠근다", async () => {
    await mountConnected({ sendMessage: undefined });

    expect(input().disabled).toBe(true);
    expect(shadow().querySelector('[data-role="send"]')).toBeNull();
  });
});

describe("formatMessageTime", () => {
  it("시:분만 보여주고 파싱할 수 없으면 비운다", () => {
    expect(formatMessageTime("2026-09-24T10:05:00+09:00")).not.toBe("");
    expect(formatMessageTime(null)).toBe("");
    expect(formatMessageTime("not-a-date")).toBe("");
  });
});

describe("MAX_MESSAGE_LENGTH", () => {
  it("백엔드 검증과 같은 2000자다", () => {
    expect(MAX_MESSAGE_LENGTH).toBe(2000);
  });

  it("입력창이 그 길이를 넘기지 못하게 한다", async () => {
    await mountConnected();
    expect(input().maxLength).toBe(MAX_MESSAGE_LENGTH);
  });
});

describe("상담 전 보던 질문", () => {
  it("답변을 보다가 연결하면 그 질문이 대화 맨 위에 남는다", async () => {
    await mountConnected({
      loadActiveConsultation: async () => null,
      requestConsultation: async () => waiting(),
    });

    // 선택한 질문과 답변은 상담 연결 후에도 대화에 남는다.
    const questions = [...shadow().querySelectorAll<HTMLButtonElement>(".question:not(.category)")];
    questions[0]?.click();

    const connect = [...shadow().querySelectorAll<HTMLButtonElement>(".connect-cta")].find((button) =>
      button.textContent?.includes("상담원 연결"),
    );
    connect?.click();
    await flush();

    expect(shadow().querySelector(".bubble.mine")?.textContent).toBe("가입은?");
    expect([...shadow().querySelectorAll(".bubble.theirs")].map((node) => node.textContent)).toContain("가입 답변");
  });

  it("보던 질문 id를 상담 요청에 실어 보낸다", async () => {
    const requested: (number | null)[] = [];

    await mountConnected({
      loadActiveConsultation: async () => null,
      requestConsultation: async ({ contextQnaId }) => {
        requested.push(contextQnaId);
        return waiting();
      },
    });

    const categories = [...shadow().querySelectorAll<HTMLButtonElement>(".category")];
    categories[0]?.click();
    const questions = [...shadow().querySelectorAll<HTMLButtonElement>(".question:not(.category)")];
    questions[0]?.click();

    [...shadow().querySelectorAll<HTMLButtonElement>(".connect-cta")]
      .find((button) => button.textContent?.includes("상담원 연결"))
      ?.click();
    await flush();

    // 서버까지 가야 상담원이 본다. 화면에만 그리면 요청자만 아는 맥락이다.
    expect(requested).toEqual([QNAS[0].id]);
  });

  it("종료 뒤 목록으로 돌아가 바로 연결하면 지난 질문을 맥락으로 붙이지 않는다", async () => {
    const requested: (number | null)[] = [];

    await mountConnected({
      loadActiveConsultation: async () => null,
      requestConsultation: async ({ contextQnaId }) => {
        requested.push(contextQnaId);
        return waiting();
      },
      cancelConsultation: async () => ({ ...waiting(), status: "CANCELED", close_reason: "USER_CANCELED" }),
    });

    // 답변을 보다가 연결했다가 대기 중에 취소한다.
    [...shadow().querySelectorAll<HTMLButtonElement>(".category")][0]?.click();
    [...shadow().querySelectorAll<HTMLButtonElement>(".question:not(.category)")][0]?.click();
    [...shadow().querySelectorAll<HTMLButtonElement>(".connect-cta")]
      .find((button) => button.textContent?.includes("상담원 연결"))
      ?.click();
    await flush();
    // 요청이 받아들여진 직후에 바로 취소할 수 있어야 한다. 다음 폴링까지 잠겨 있으면 안 된다.
    expect(shadow().querySelector<HTMLButtonElement>("button.cancel")?.disabled).toBe(false);
    shadow().querySelector<HTMLButtonElement>("button.cancel")?.click();
    await flush();
    expect(shadow().querySelector(".notice")?.textContent).toContain("취소");

    // 종료 화면에서 목록으로 나와 질문을 보지 않고 바로 다시 연결한다.
    [...shadow().querySelectorAll<HTMLButtonElement>(".connect-cta")]
      .find((button) => button.textContent?.includes("질문 목록으로 이동"))
      ?.click();
    [...shadow().querySelectorAll<HTMLButtonElement>(".connect-cta")]
      .find((button) => button.textContent?.includes("상담원 연결"))
      ?.click();
    await flush();

    // 두 번째 상담은 목록에서 시작했다. 지난 상담 때 읽던 질문이 따라오면 상담원이 엉뚱한 맥락을 본다.
    expect(requested).toEqual([QNAS[0].id, null]);
  });

  it("서버가 남긴 사본을 Q&A 목록보다 먼저 쓴다", async () => {
    // 상담을 연 뒤 Q&A가 고쳐졌다. 요청자가 읽던 글은 서버 사본에만 남아 있다.
    await mountConnected({
      loadActiveConsultation: async () => ({
        ...connected(),
        context_qna: { id: QNAS[0].id, question: "그때 읽던 질문", answer: "그때 읽던 답변" },
      }),
    });

    expect(shadow().querySelector(".qna-context-question")?.textContent).toBe("그때 읽던 질문");
    expect(shadow().querySelector(".qna-context-answer")?.textContent).toBe("그때 읽던 답변");
  });

  it("질문을 보지 않고 바로 연결하면 맥락 카드를 붙이지 않는다", async () => {
    await mountConnected({
      loadActiveConsultation: async () => null,
      requestConsultation: async () => waiting(),
    });

    const connect = [...shadow().querySelectorAll<HTMLButtonElement>(".connect-cta")].find((button) =>
      button.textContent?.includes("상담원 연결"),
    );
    connect?.click();
    await flush();

    expect(shadow().querySelector(".qna-context")).toBeNull();
  });
});
