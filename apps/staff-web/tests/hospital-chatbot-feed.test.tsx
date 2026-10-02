import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useHospitalChatbotFeed } from "@/hooks/hospital-chatbot/useHospitalChatbotFeed";
import { subscribeHospitalChatbotQueue } from "@/lib/hospital-chatbot/queue-subscription";

const mocks = vi.hoisted(() => ({
  leave: vi.fn(),
  get: vi.fn(),
  event: () => {},
  ready: () => {},
  fail: () => {},
  state: (state: { current: string }) => {
    void state;
  },
}));
vi.mock("@/lib/common/api", () => ({
  api: { get: (...args: unknown[]) => mocks.get(...args) },
  isApiRequestCanceledError: () => false,
}));
vi.mock("@/lib/common/realtime", () => ({
  realtime: () => ({
    connector: {
      pusher: {
        connection: {
          bind: (_: string, handler: typeof mocks.state) => {
            mocks.state = handler;
          },
          unbind: vi.fn(),
        },
      },
    },
    private: () => {
      const channel = {
        listen: (_: string, handler: typeof mocks.event) => {
          mocks.event = handler;
          return channel;
        },
        subscribed: (handler: typeof mocks.ready) => {
          mocks.ready = handler;
          return channel;
        },
        error: (handler: typeof mocks.fail) => {
          mocks.fail = handler;
          return channel;
        },
      };
      return channel;
    },
    leave: mocks.leave,
  }),
}));
const row = (id: number) => ({
  id,
  status: "WAITING",
  hospital: { id, name: "뷰랩의원" },
  requester: { name: "담당자" },
  assigned_staff: { id: null, name: null },
});
const result = (ids: number[], cursor: string | null = null) => ({
  success: true,
  data: ids.map(row),
  meta: { next_cursor: cursor, status_counts: { all: 3, active: 3, closed: 0 } },
});
const flush = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};
beforeEach(() => {
  mocks.leave.mockClear();
  vi.useFakeTimers();
  mocks.get.mockReset();
  mocks.get.mockResolvedValue(result([1], "다음"));
});
it("사이드바가 구독 중이면 상담 목록을 나가도 채널을 유지한다", () => {
  const menu = vi.fn();
  const list = vi.fn();
  const stopMenu = subscribeHospitalChatbotQueue(menu);
  const stopList = subscribeHospitalChatbotQueue(list);
  mocks.event();
  expect(menu).toHaveBeenCalledTimes(1);
  expect(list).toHaveBeenCalledTimes(1);
  stopList();
  expect(mocks.leave).not.toHaveBeenCalled();
  mocks.event();
  expect(menu).toHaveBeenCalledTimes(2);
  expect(list).toHaveBeenCalledTimes(1);
  stopMenu();
  expect(mocks.leave).toHaveBeenCalledWith("hospital-chatbot.queue");
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("상담 무한 목록", () => {
  it("읽음 처리보다 늦게 도착한 이전 목록 응답이 미확인 수를 복원하지 않는다", async () => {
    const { result: hook } = renderHook(() => useHospitalChatbotFeed({ status: "WAITING" }));
    await flush();
    let resolve!: (value: ReturnType<typeof result>) => void;
    mocks.get.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    act(() => hook.current.refresh());
    act(() => window.dispatchEvent(new CustomEvent("hospital-chatbot:read", { detail: { id: 1, count: 0 } })));
    const stale = result([1]);
    Object.assign(stale.data[0], { unread_count: 3 });
    await act(async () => resolve(stale));
    expect(hook.current.rows[0].unreadCount).toBe(0);
    const fresh = result([1]);
    Object.assign(fresh.data[0], { unread_count: 1 });
    mocks.get.mockResolvedValueOnce(fresh);
    act(() => hook.current.refresh());
    await flush();
    expect(hook.current.rows[0].unreadCount).toBe(1);
  });
  it("채널 구독 성공 중에는 폴링하지 않고 끊기면 다시 조회한다", async () => {
    renderHook(() => useHospitalChatbotFeed({ status: "WAITING", sort: "manage" }));
    await flush();
    act(() => mocks.ready());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    mocks.get.mockClear();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000);
    });
    expect(mocks.get).not.toHaveBeenCalled();
    act(() => mocks.state({ current: "disconnected" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(mocks.get).toHaveBeenCalledTimes(1);
  });
  it("커서로 추가 조회하고 중복 행은 한 번만 표시한다", async () => {
    const { result: hook } = renderHook(() => useHospitalChatbotFeed({ status: "WAITING" }));
    await flush();
    mocks.get.mockResolvedValueOnce(result([1, 2], null));
    act(() => hook.current.loadMore());
    await flush();
    expect(mocks.get.mock.calls[1][1].cursor).toBe("다음");
    expect(hook.current.rows.map((item) => item.id)).toEqual([1, 2]);
    expect(hook.current.meta?.next_cursor).toBeNull();
  });
  it("아래쪽을 읽는 동안 실시간 변경은 목록을 움직이지 않고 갱신을 안내한다", async () => {
    const { result: hook } = renderHook(() => useHospitalChatbotFeed({ status: "WAITING" }));
    await flush();
    mocks.get.mockClear();
    act(() => {
      hook.current.onScroll(300);
      mocks.event();
    });
    expect(hook.current.changed).toBe(true);
    act(() => hook.current.loadMore());
    expect(mocks.get).not.toHaveBeenCalled();
    expect(hook.current.rows).toHaveLength(1);
  });
  it("추가 조회 실패 시 기존 목록을 유지한다", async () => {
    const { result: hook } = renderHook(() => useHospitalChatbotFeed({ status: "WAITING" }));
    await flush();
    mocks.get.mockRejectedValueOnce(new Error("연결 실패"));
    act(() => hook.current.loadMore());
    await flush();
    expect(hook.current.rows).toHaveLength(1);
    expect(hook.current.error).toBe("연결 실패");
  });
});
