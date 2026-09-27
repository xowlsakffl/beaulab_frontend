import { afterEach, describe, expect, it } from "vitest";

import {
  createHospitalChatbot,
  type HospitalChatbotAvailability,
  type HospitalChatbotConsultation,
  type HospitalChatbotInstance,
  type HospitalChatbotQna,
} from "../src/index";

const QNAS: HospitalChatbotQna[] = [
  { id: 1, folder_id: 10, parent_folder_id: null, folder_name: "병원회원",
          parent_folder_name: null, category: "병원회원", question: "가입은 어떻게 하나요?", answer: "가입 답변", sort_order: 1 },
  { id: 2, folder_id: 20, parent_folder_id: null, folder_name: "병원회원",
          parent_folder_name: null, category: "병원회원", question: "탈퇴는 어떻게 하나요?", answer: "탈퇴 답변", sort_order: 2 },
  { id: 3, folder_id: 30, parent_folder_id: null, folder_name: "충전금",
          parent_folder_name: null, category: "충전금", question: "충전금은 어디서 보나요?", answer: "충전금 답변", sort_order: 3 },
];

const OPEN: HospitalChatbotAvailability = {
  timezone: "Asia/Seoul",
  checked_at: "2026-09-24T10:00:00+09:00",
  is_available: true,
  reason: "OPEN",
  message: null,
  next_open_at: null,
};

function shadow(): ShadowRoot {
  const host = document.querySelector("[data-beaulab-hospital-chatbot]");
  if (!host?.shadowRoot) throw new Error("SDK host is not mounted");
  return host.shadowRoot;
}

function bodyText(): string {
  return shadow().querySelector(".body")?.textContent ?? "";
}

function buttons(selector: string): HTMLButtonElement[] {
  return [...shadow().querySelectorAll<HTMLButtonElement>(selector)];
}

function buttonWith(selector: string, label: string): HTMLButtonElement {
  const found = buttons(selector).find((button) => button.textContent?.includes(label));
  if (!found) throw new Error(`"${label}" 버튼을 찾지 못했다. 현재 화면: ${bodyText()}`);
  return found;
}

/** 상담 어댑터까지 붙인 인스턴스를 띄우고, 첫 로딩이 끝날 때까지 기다린다. */
async function mount(
  overrides: Partial<Parameters<typeof createHospitalChatbot>[0]> = {},
): Promise<HospitalChatbotInstance> {
  const chatbot = createHospitalChatbot({
    loadQnas: async () => QNAS,
    loadAvailability: async () => OPEN,
    loadActiveConsultation: async () => null,
    initiallyOpen: true,
    ...overrides,
  });

  chatbot.mount();
  // loadQnas → loadAvailability → syncConsultation 이 순서대로 풀리도록 몇 틱 넘긴다.
  for (let tick = 0; tick < 6; tick++) await Promise.resolve();

  return chatbot;
}

function waitingConsultation(): HospitalChatbotConsultation {
  return {
    id: 42,
    status: "WAITING",
    requested_at: new Date().toISOString(),
    connected_at: null,
    ended_at: null,
    canceled_at: null,
    close_reason: null,
    assigned_staff_name: null,
    last_message_sequence: 0,
  };
}

let instance: HospitalChatbotInstance | null = null;

afterEach(() => {
  instance?.destroy();
  instance = null;
});

describe("질문 탐색", () => {
  it("분류 목록을 먼저 보여주고 질문은 감춘다", async () => {
    instance = await mount();

    expect(bodyText()).toContain("병원회원");
    expect(bodyText()).toContain("충전금");
    expect(bodyText()).not.toContain("가입은 어떻게 하나요?");

    // 분류 옆에 문항 수가 붙는다.
    const counts = [...shadow().querySelectorAll(".category-count")].map((node) => node.textContent);
    expect(counts).toEqual(["2", "1"]);
  });

  it("분류를 고르면 그 분류의 질문만 나온다", async () => {
    instance = await mount();

    buttonWith(".category", "병원회원").click();

    expect(bodyText()).toContain("가입은 어떻게 하나요?");
    expect(bodyText()).toContain("탈퇴는 어떻게 하나요?");
    // 다른 분류의 질문은 섞이지 않는다.
    expect(bodyText()).not.toContain("충전금은 어디서 보나요?");
    expect(shadow().querySelector(".crumb-title")?.textContent).toBe("병원회원");
  });

  it("되돌아가기로 분류 목록에 복귀한다", async () => {
    instance = await mount();

    buttonWith(".category", "병원회원").click();
    shadow().querySelector<HTMLButtonElement>(".crumb-back")?.click();

    expect(bodyText()).toContain("충전금");
    expect(bodyText()).not.toContain("가입은 어떻게 하나요?");
  });

  it("답변을 닫으면 처음이 아니라 보고 있던 분류로 돌아간다", async () => {
    instance = await mount();

    buttonWith(".category", "병원회원").click();
    buttonWith(".question", "가입은 어떻게 하나요?").click();
    expect(bodyText()).toContain("가입 답변");

    buttonWith(".back", "다른 질문 보기").click();

    // 분류 목록이 아니라 병원회원 질문 목록이어야 한다.
    expect(bodyText()).toContain("탈퇴는 어떻게 하나요?");
    expect(shadow().querySelector(".crumb-title")?.textContent).toBe("병원회원");
  });
});

describe("상담원 연결 버튼", () => {
  it("요청 어댑터가 없으면 아예 노출하지 않는다", async () => {
    instance = await mount();

    expect(buttons(".connect-cta")).toHaveLength(0);
  });

  it("분류 목록·질문 목록·답변 화면 모두에 있다", async () => {
    instance = await mount({ requestConsultation: async () => waitingConsultation() });

    expect(buttons(".connect-cta")).toHaveLength(1);

    buttonWith(".category", "병원회원").click();
    expect(buttons(".connect-cta")).toHaveLength(1);

    buttonWith(".question", "가입은 어떻게 하나요?").click();
    expect(buttons(".connect-cta")).toHaveLength(1);
  });

  it("누르면 상담을 요청하고 대기 화면으로 넘어간다", async () => {
    let requested = 0;

    instance = await mount({
      requestConsultation: async () => {
        requested += 1;
        return waitingConsultation();
      },
      cancelConsultation: async () => null,
    });

    buttonWith(".connect-cta", "상담원 연결").click();
    for (let tick = 0; tick < 6; tick++) await Promise.resolve();

    expect(requested).toBe(1);
    expect(bodyText()).toContain("상담원을 연결하고 있습니다");
    // 대기 중에는 입력창이 보이되 비활성이다(PRD D-06).
    expect(shadow().querySelector<HTMLInputElement>(".composer input")?.disabled).toBe(true);
  });

  it("연결 불가 시간이면 잠기고 사유를 함께 보여준다", async () => {
    instance = await mount({
      loadAvailability: async () => ({
        ...OPEN,
        is_available: false,
        reason: "FORCE_CLOSED",
        message: "상담원 연결 시간이 아닙니다.",
      }),
      requestConsultation: async () => {
        throw new Error("연결 불가 시간에는 요청이 나가면 안 된다");
      },
    });

    expect(buttonWith(".connect-cta", "상담원 연결").disabled).toBe(true);
    expect(bodyText()).toContain("상담원 연결 시간이 아닙니다.");
  });

  it("요청이 실패하면 사유를 화면에 보여준다", async () => {
    instance = await mount({
      requestConsultation: async () => {
        throw new Error("지금은 상담원 연결이 어렵습니다.");
      },
    });

    buttonWith(".connect-cta", "상담원 연결").click();
    for (let tick = 0; tick < 6; tick++) await Promise.resolve();

    expect(shadow().querySelector(".alert")?.textContent).toBe("지금은 상담원 연결이 어렵습니다.");
  });
});

describe("상담원이 종료했을 때", () => {
  it("폴링이 종료를 감지하면 종료 화면으로 바뀐다", async () => {
    let active: HospitalChatbotConsultation | null = {
      ...waitingConsultation(),
      status: "CONNECTED",
      connected_at: new Date().toISOString(),
      assigned_staff_name: "김상담",
    };

    instance = await mount({
      loadActiveConsultation: async () => active,
      requestConsultation: async () => waitingConsultation(),
    });

    expect(bodyText()).toContain("김상담 상담원과 연결되었습니다");

    // 상담원이 종료하면 활성 상담 조회는 null을 준다.
    active = null;
    await (instance as unknown as { syncConsultation: () => Promise<void> }).syncConsultation?.();
    for (let tick = 0; tick < 6; tick++) await Promise.resolve();

    expect(bodyText()).toContain("상담이 종료되었습니다");

    // 종료 화면에서는 질문 목록으로만 보낸다. 새 상담은 거기서 시작한다.
    buttonWith(".connect-cta", "질문 목록으로 이동").click();

    expect(bodyText()).toContain("병원회원");
    expect(buttonWith(".connect-cta", "상담원 연결").disabled).toBe(false);
  });

  it("대기 만료도 같은 종료 화면으로 보낸다", async () => {
    let active: HospitalChatbotConsultation | null = waitingConsultation();

    instance = await mount({
      loadActiveConsultation: async () => active,
      requestConsultation: async () => waitingConsultation(),
    });

    expect(bodyText()).toContain("상담원을 연결하고 있습니다");

    // 30분이 지나면 서버가 취소하고 활성 상담 조회는 null을 준다.
    active = null;
    await (instance as unknown as { syncConsultation: () => Promise<void> }).syncConsultation?.();
    for (let tick = 0; tick < 6; tick++) await Promise.resolve();

    expect(bodyText()).toContain("상담 요청이 종료되었습니다");
    buttonWith(".connect-cta", "질문 목록으로 이동").click();
    expect(bodyText()).toContain("병원회원");
  });
});

describe("Q&A가 없거나 못 불러올 때", () => {
  it("한 건도 없으면 빈 화면을 알리되 상담원 연결은 막지 않는다", async () => {
    instance = await mount({ loadQnas: async () => [], requestConsultation: async () => waitingConsultation() });

    // 등록된 질문이 없다고 상담까지 막으면 사람을 부를 길이 사라진다.
    expect(bodyText()).toContain("현재 등록된 질문이 없습니다");
    expect(buttonWith(".connect-cta", "상담원 연결")).toBeTruthy();
  });

  it("불러오지 못하면 사유와 다시 시도를 보여준다", async () => {
    instance = await mount({
      loadQnas: async () => {
        throw new Error("목록을 가져오지 못했습니다");
      },
    });

    expect(bodyText()).toContain("목록을 가져오지 못했습니다");
    expect(buttonWith(".connect-cta", "다시 시도")).toBeTruthy();
  });

  it("다시 시도를 누르면 한 번 더 부른다", async () => {
    let calls = 0;

    instance = await mount({
      loadQnas: async () => {
        calls += 1;
        if (calls === 1) throw new Error("일시적인 실패");
        return QNAS;
      },
    });

    buttonWith(".connect-cta", "다시 시도").click();
    for (let tick = 0; tick < 8; tick++) await Promise.resolve();

    expect(calls).toBe(2);
    expect(bodyText()).toContain("병원회원");
  });
});

describe("사용자가 직접 끝낼 때", () => {
  it("대기 중에는 요청 취소, 연결 후에는 상담 종료를 보여준다", async () => {
    let active: HospitalChatbotConsultation | null = waitingConsultation();
    const closed: string[] = [];

    instance = await mount({
      loadActiveConsultation: async () => active,
      requestConsultation: async () => waitingConsultation(),
      cancelConsultation: async () => {
        closed.push("cancel");
        return null;
      },
      endConsultation: async () => {
        closed.push("end");
        return null;
      },
    });

    expect(buttonWith(".cancel", "요청 취소")).toBeTruthy();

    // 상담원이 연결하면 같은 자리 버튼이 종료로 바뀐다.
    active = { ...waitingConsultation(), status: "CONNECTED", connected_at: new Date().toISOString() };
    await (instance as unknown as { syncConsultation: () => Promise<void> }).syncConsultation?.();
    for (let tick = 0; tick < 6; tick++) await Promise.resolve();

    const end = buttonWith(".cancel", "상담 종료");
    active = null;
    end.click();
    for (let tick = 0; tick < 6; tick++) await Promise.resolve();

    // 취소가 아니라 종료 어댑터가 불려야 서버에 남는 사유가 갈린다.
    expect(closed).toEqual(["end"]);
    expect(bodyText()).toContain("상담이 종료되었습니다");
  });

  it("끝내기 버튼은 입력 줄 밖에 둔다", async () => {
    instance = await mount({
      loadActiveConsultation: async () => ({
        ...waitingConsultation(),
        status: "CONNECTED",
        connected_at: new Date().toISOString(),
      }),
      endConsultation: async () => null,
      sendMessage: async () => null,
    });

    // 같은 줄에 두면 340px 패널에서 입력칸이 손가락만 해진다.
    expect(shadow().querySelector(".composer .cancel")).toBeNull();
    expect(shadow().querySelector(".composer-foot .cancel")).toBeTruthy();
    // 입력 줄에는 입력칸과 전송 버튼만 남는다.
    expect(shadow().querySelectorAll(".composer > *")).toHaveLength(2);
  });

  it("연결을 요청하는 동안 끝내기 버튼이 취소 중이라고 하지 않는다", async () => {
    let resolveRequest: (value: HospitalChatbotConsultation) => void = () => {};

    instance = await mount({
      loadActiveConsultation: async () => null,
      requestConsultation: () => new Promise((resolve) => (resolveRequest = resolve)),
      cancelConsultation: async () => null,
    });

    buttonWith(".connect-cta", "상담원 연결").click();
    for (let tick = 0; tick < 6; tick++) await Promise.resolve();

    // 요청이 아직 돌아오지 않은 구간. 누르지도 않은 취소가 돌아가는 것처럼 보이면 안 된다.
    resolveRequest(waitingConsultation());
    for (let tick = 0; tick < 8; tick++) await Promise.resolve();

    const close = shadow().querySelector(".composer-dock .cancel");
    expect(close?.textContent).toBe("요청 취소");
  });

  it("종료 어댑터가 없으면 버튼을 감춘다", async () => {
    instance = await mount({
      loadActiveConsultation: async () => ({
        ...waitingConsultation(),
        status: "CONNECTED",
        connected_at: new Date().toISOString(),
      }),
      cancelConsultation: async () => null,
    });

    expect(buttons(".cancel")).toHaveLength(0);
  });
});

describe("폴더 기반 분류", () => {
  it("소분류는 상위와 함께 보여 어디 아래인지 드러낸다", async () => {
    instance = await mount({
      loadQnas: async () => [
        {
          id: 1,
          folder_id: 20,
          parent_folder_id: null,
          folder_name: "병원회원",
          parent_folder_name: null,
          category: "병원회원",
          question: "가입은?",
          answer: "가입 답변",
          sort_order: 1,
        },
        {
          id: 2,
          folder_id: 21,
          parent_folder_id: 20,
          folder_name: "탈퇴",
          parent_folder_name: "병원회원",
          category: "탈퇴",
          question: "탈퇴는?",
          answer: "탈퇴 답변",
          sort_order: 2,
        },
      ],
    });

    const labels = [...shadow().querySelectorAll(".category-label")].map((node) => node.textContent);

    expect(labels).toContain("병원회원");
    expect(labels).toContain("병원회원 > 탈퇴");
  });

  it("폴더가 없으면 기타로 모은다", async () => {
    instance = await mount({
      loadQnas: async () => [
        {
          id: 1,
          folder_id: null,
          parent_folder_id: null,
          folder_name: null,
          parent_folder_name: null,
          category: "",
          question: "어디에도 없는 질문",
          answer: "답변",
          sort_order: 1,
        },
      ],
    });

    expect([...shadow().querySelectorAll(".category-label")].map((n) => n.textContent)).toEqual(["기타"]);
  });
});

describe("상위에 직접 달린 질문이 없을 때", () => {
  it("그래도 소분류가 상위와 함께 보인다", async () => {
    // 대분류를 순수 컨테이너로 쓰는 경우다. 서버가 상위 이름을 주므로
    // 다른 질문에서 유추할 필요가 없다.
    instance = await mount({
      loadQnas: async () => [
        {
          id: 1,
          folder_id: 21,
          parent_folder_id: 20,
          folder_name: "탈퇴",
          parent_folder_name: "병원회원",
          category: "탈퇴",
          question: "탈퇴는?",
          answer: "탈퇴 답변",
          sort_order: 1,
        },
      ],
    });

    expect([...shadow().querySelectorAll(".category-label")].map((n) => n.textContent)).toEqual(["병원회원 > 탈퇴"]);
  });
});
