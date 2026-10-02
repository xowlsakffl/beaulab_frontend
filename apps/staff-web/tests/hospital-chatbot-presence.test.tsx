import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useHospitalChatbotPresence } from "@/hooks/hospital-chatbot/useHospitalChatbotPresence";

type Member = { id: string; actor: string };
const events = vi.hoisted(() => ({
  here: (_: Member[]) => {},
  join: (_: Member) => {},
  leave: (_: Member) => {},
  state: (_: { current: string }) => {},
  fail: () => {},
  leaveChannel: vi.fn(),
  joinChannel: vi.fn(),
}));
vi.mock("@/lib/common/realtime", () => ({
  realtime: () => ({
    connector: {
      pusher: {
        connection: {
          bind: (_: string, fn: typeof events.state) => {
            events.state = fn;
          },
          unbind: vi.fn(),
        },
      },
    },
    join: (name: string) => {
      events.joinChannel(name);
      const channel = {
        here: (fn: typeof events.here) => {
          events.here = fn;
          return channel;
        },
        joining: (fn: typeof events.join) => {
          events.join = fn;
          return channel;
        },
        leaving: (fn: typeof events.leave) => {
          events.leave = fn;
          return channel;
        },
        subscribed: () => channel,
        error: (fn: typeof events.fail) => {
          events.fail = fn;
          return channel;
        },
      };
      return channel;
    },
    leave: events.leaveChannel,
  }),
}));
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
describe("병의원 온라인 표시", () => {
  it("확인 전과 연결 장애는 미확인이고 직원 접속은 온라인으로 세지 않는다", async () => {
    const { result } = renderHook(() => useHospitalChatbotPresence(1, true));
    expect(result.current).toBeNull();
    act(() => events.here([{ id: "staff:1", actor: "staff" }]));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(result.current).toBe(false);
    act(() => events.join({ id: "1", actor: "hospital" }));
    expect(result.current).toBe(true);
    act(() => events.state({ current: "disconnected" }));
    expect(result.current).toBeNull();
  });
  it("마지막 병의원 계정이 나간 뒤 유예하며 재접속하면 온라인을 유지한다", async () => {
    const { result } = renderHook(() => useHospitalChatbotPresence(2, true));
    act(() =>
      events.here([
        { id: "1", actor: "hospital" },
        { id: "2", actor: "hospital" },
      ]),
    );
    act(() => events.leave({ id: "1", actor: "hospital" }));
    expect(result.current).toBe(true);
    act(() => events.leave({ id: "2", actor: "hospital" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });
    expect(result.current).toBe(true);
    act(() => events.join({ id: "2", actor: "hospital" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(8000);
    });
    expect(result.current).toBe(true);
    act(() => events.leave({ id: "2", actor: "hospital" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(8000);
    });
    expect(result.current).toBe(false);
  });
  it("같은 병의원 행은 채널을 공유하고 마지막 구독 해제 시 정리한다", () => {
    const first = renderHook(() => useHospitalChatbotPresence(3, true));
    const second = renderHook(() => useHospitalChatbotPresence(3, true));
    expect(events.joinChannel).toHaveBeenCalledTimes(1);
    first.unmount();
    expect(events.leaveChannel).not.toHaveBeenCalled();
    second.unmount();
    expect(events.leaveChannel).toHaveBeenCalledWith("hospital-chatbot.presence.3");
  });
});
