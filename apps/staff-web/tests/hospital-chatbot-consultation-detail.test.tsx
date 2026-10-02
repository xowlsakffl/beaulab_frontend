import React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GlobalAlertProvider } from "@beaulab/ui-admin";

/** 상담 상세는 같은 latestKey를 쓴다. 뒤 요청이 앞 요청을 끊는 상황을 흉내 낸다. */
class CanceledError extends Error {
  constructor() {
    super("Canceled");
    this.name = "ApiRequestCanceledError";
  }
}

const get = vi.fn();
const post = vi.fn();
const realtimeMock = vi.hoisted(() => vi.fn((): unknown => null));

vi.mock("@/lib/common/api", () => ({
  api: {
    get: (...args: unknown[]) =>
      args[0] === "/hospital-chatbot/message-settings"
        ? Promise.resolve({
            success: true,
            data: {
              macros: [{ shortcut: "확인", content: "문의하신 내용을 확인하고 있습니다. 잠시만 기다려 주세요." }],
            },
          })
        : get(...args),
    post: (...args: unknown[]) => post(...args),
  },
  isApiRequestCanceledError: (error: unknown) => error instanceof CanceledError,
}));
vi.mock("@/lib/common/auth/session", () => ({ getSession: () => ({ profile: { id: 5 } }) }));
vi.mock("@/lib/common/realtime", () => ({ realtime: realtimeMock }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const consultation = {
  id: 7,
  status: "CONNECTED",
  hospital: { id: 3, name: "뷰랩 병의원" },
  requester: { account_hospital_id: 11, name: "홍길동" },
  assigned_staff: { id: 5, name: "김상담" },
  requested_at: "2026-09-24T10:00:00+09:00",
  connected_at: "2026-09-24T10:01:00+09:00",
  ended_at: null,
  canceled_at: null,
  close_reason: null,
  waiting_seconds: 60,
  last_message_at: null,
  last_message_sequence: 0,
  source_page_path: "/dashboard",
};

async function importClient() {
  const loaded = await import("@/components/hospital-chatbot/consultations/HospitalChatbotConversationPanel");
  return loaded.HospitalChatbotConversationPanel;
}

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  realtimeMock.mockReset().mockReturnValue(null);
});
afterEach(cleanup);

describe("상담 대화 패널 첫 로드", () => {
  it("복귀 시 누락된 200개 초과 메시지를 끝까지 가져온다", async () => {
    const cursors: (number | undefined)[] = [];
    get.mockImplementation(async (path: string, query?: { after_sequence?: number }) => {
      if (!path.endsWith("/messages")) return { success: true, data: consultation };
      const cursor = query?.after_sequence;
      cursors.push(cursor);
      const start = cursor === undefined ? 1 : cursor + 1;
      const end = cursor === undefined ? 1 : Math.min(start + 199, 452);
      return {
        success: true,
        data: Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => ({
          id: start + i,
          consultation_id: 7,
          sequence: start + i,
          sender_type: "AGENT",
          content: `복구 대화 ${start + i}`,
          created_at: null,
        })),
      };
    });
    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );
    await screen.findByText("복구 대화 1");
    fireEvent.focus(window);
    await screen.findByText("복구 대화 452");
    expect(cursors).toEqual([undefined, 1, 201, 401]);
    expect(screen.getByText("복구 대화 202")).toBeTruthy();
  });

  it("구독 성공이 최초 상세 요청을 중복 실행하거나 취소하지 않는다", async () => {
    let subscribed!: () => void;
    const channel = {
      subscribed: (callback: () => void) => {
        subscribed = callback;
      },
      error: vi.fn(),
      listen: vi.fn(),
    };
    realtimeMock.mockReturnValue({
      private: () => channel,
      leave: vi.fn(),
      connector: { pusher: { connection: { bind: vi.fn(), unbind: vi.fn() } } },
    });
    let resolve!: (value: unknown) => void;
    get.mockImplementation(async (path: string) => ({
      success: true,
      data: path.endsWith("/messages") ? [] : consultation,
    }));
    get.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );
    act(() => subscribed());
    expect(get).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ success: true, data: consultation }));
    await screen.findByLabelText("상담 메시지 입력");
    await waitFor(() => expect(get).toHaveBeenCalledTimes(4));
    expect(screen.queryByText("상담 불러오는 중")).toBeNull();
  });
  it("자주 쓰는 답변은 입력만 하고 Shift+Enter로 전송하지 않는다", async () => {
    get.mockImplementation(async (path: string) => ({
      success: true,
      data: path.endsWith("/messages") ? [] : consultation,
    }));
    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );
    const input = await screen.findByLabelText("상담 메시지 입력");
    expect(input.tagName).toBe("TEXTAREA");
    fireEvent.click(screen.getByRole("button", { name: "자주 쓰는 답변" }));
    fireEvent.click(await screen.findByText("#확인"));
    expect((input as HTMLTextAreaElement).value).toContain("문의하신 내용을 확인");
    expect(post).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(post).not.toHaveBeenCalled();
  });

  it("매크로 Enter는 문구만 채우고 한글 조합 중에는 선택하지 않는다", async () => {
    get.mockImplementation(async (path: string) => ({
      success: true,
      data: path.endsWith("/messages") ? [] : consultation,
    }));
    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );
    const input = (await screen.findByLabelText("상담 메시지 입력")) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "#확인", selectionStart: 3 } });
    await screen.findByText("#확인", { selector: "span" });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(input.value).toBe("#확인");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input.value).toContain("문의하신 내용을 확인");
    expect(post).not.toHaveBeenCalled();
  });

  it("한국 시간 기준으로 날짜가 바뀔 때만 구분선을 표시한다", async () => {
    get.mockImplementation(async (path: string) => ({
      success: true,
      data: path.endsWith("/messages")
        ? [
            { id: 1, sequence: 1, sender_type: "AGENT", content: "첫날", created_at: "2026-09-30T14:59:00Z" },
            { id: 2, sequence: 2, sender_type: "AGENT", content: "다음날", created_at: "2026-09-30T15:00:00Z" },
            { id: 3, sequence: 3, sender_type: "AGENT", content: "같은날", created_at: "2026-09-30T15:01:00Z" },
          ]
        : consultation,
    }));
    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );
    await screen.findByText("같은날");
    expect(screen.getAllByText("2026년 9월 30일 (수)")).toHaveLength(1);
    expect(screen.getAllByText("2026년 10월 1일 (목)")).toHaveLength(1);
  });

  it("히스토리 아이콘을 누르면 공통 히스토리로 상태 변경을 표시한다", async () => {
    get.mockImplementation(async (path: string) => ({
      success: true,
      data: path.endsWith("/messages")
        ? []
        : {
            ...consultation,
            status_histories: [
              {
                from_status: "WAITING",
                to_status: "CONNECTED",
                actor_type: "AGENT",
                reason: null,
                occurred_at: "2026-09-24T10:01:00+09:00",
              },
            ],
          },
    }));
    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );
    const history = await screen.findByRole("button", { name: "히스토리" });
    expect(screen.queryByText("상태 변경")).toBeNull();
    fireEvent.click(history);
    expect(await screen.findByText("상태 변경")).toBeTruthy();
    expect(screen.getByText("상담원")).toBeTruthy();
    expect(screen.queryByText(/상태 이력 .*건/)).toBeNull();
  });

  it("응답 유실 후 같은 메시지를 재전송할 때 ID를 유지한다", async () => {
    get.mockImplementation(async (path: string) => ({
      success: true,
      data: path.endsWith("/messages") ? [] : consultation,
    }));
    post.mockRejectedValue(new Error("응답 유실"));
    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );
    const input = await screen.findByLabelText("상담 메시지 입력");
    fireEvent.change(input, { target: { value: "재전송 문의" } });
    fireEvent.click(screen.getByRole("button", { name: "전송" }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole("button", { name: "전송" }).hasAttribute("disabled")).toBe(false));
    fireEvent.click(screen.getByRole("button", { name: "전송" }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(post.mock.calls[1][1].client_message_id).toBe(post.mock.calls[0][1].client_message_id);
  });

  it("이전 메시지를 불러와도 최신 메시지를 유지한다", async () => {
    const message = (sequence: number) => ({
      id: sequence,
      consultation_id: 7,
      sequence,
      sender_type: "AGENT",
      content: `대화 ${sequence}`,
      created_at: null,
    });
    get.mockImplementation(async (path: string, query?: { before_sequence?: number }) =>
      path.endsWith("/messages")
        ? {
            success: true,
            data: [message(query?.before_sequence ? 1 : 201)],
            meta: { has_older: !query?.before_sequence },
          }
        : { success: true, data: consultation },
    );
    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "이전 대화 불러오기" }));
    await screen.findByText("대화 1");
    expect(screen.getByText("대화 201")).toBeTruthy();
    expect(get.mock.calls.some(([, query]) => query?.before_sequence === 201)).toBe(true);
    expect(screen.queryByRole("button", { name: "이전 대화 불러오기" })).toBeNull();
  });

  it("끊긴 요청 때문에 에러 화면을 띄우지 않는다", async () => {
    // StrictMode의 이중 마운트처럼 첫 조회가 끊기고 두 번째가 성공하는 순서다.
    get
      .mockRejectedValueOnce(new CanceledError())
      .mockResolvedValueOnce({ success: true, data: consultation })
      .mockResolvedValue({ success: true, data: [] });

    const Client = await importClient();
    // StrictMode가 이펙트를 두 번 돌린다. 개발 모드에서 실제로 끊김이 생기는 경로다.
    render(
      <React.StrictMode>
        <GlobalAlertProvider>
          <Client consultationId={7} />
        </GlobalAlertProvider>
      </React.StrictMode>,
    );

    await waitFor(() => expect(screen.getByText("뷰랩 병의원")).toBeTruthy());
    expect(screen.queryByText("상담을 불러오지 못했습니다")).toBeNull();
  });

  it("진짜 실패는 그대로 보여 준다", async () => {
    get.mockRejectedValue(new Error("네트워크가 끊겼습니다."));

    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );

    await waitFor(() => expect(screen.getByText("상담을 불러오지 못했습니다")).toBeTruthy());
    expect(screen.getByText("네트워크가 끊겼습니다.")).toBeTruthy();
  });
});
