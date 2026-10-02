// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackHospitalPresence } from "../lib/hospital-chatbot/presence";

let visibility: DocumentVisibilityState;
let stop: (() => void) | undefined;
const channels: { ready: () => void; fail: () => void }[] = [];
const client = {
  join: vi.fn(() => {
    const callbacks = { ready: () => {}, fail: () => {} };
    channels.push(callbacks);
    return {
      subscribed: (fn: () => void) => {
        callbacks.ready = fn;
      },
      error: (fn: () => void) => {
        callbacks.fail = fn;
      },
    };
  }),
  leave: vi.fn(),
};
const setVisibility = (value: DocumentVisibilityState) => {
  visibility = value;
  document.dispatchEvent(new Event("visibilitychange"));
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  channels.length = 0;
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
});
afterEach(() => {
  stop?.();
  stop = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
});
describe("병의원 서비스 탭 접속", () => {
  it("채팅창과 무관하게 활성 탭에서 접속하고 비활성화 시 나간다", () => {
    stop = trackHospitalPresence(client, 12);
    expect(client.join).toHaveBeenCalledWith("hospital-chatbot.presence.12");
    window.dispatchEvent(new Event("focus"));
    expect(client.join).toHaveBeenCalledTimes(1);
    setVisibility("hidden");
    expect(client.leave).toHaveBeenCalledWith("hospital-chatbot.presence.12");
    setVisibility("visible");
    expect(client.join).toHaveBeenCalledTimes(2);
  });
  it("인증 실패 후 재시도하고 성공하면 재시도 간격을 초기화한다", () => {
    stop = trackHospitalPresence(client, 12);
    channels[0].fail();
    vi.advanceTimersByTime(1000);
    expect(client.join).toHaveBeenCalledTimes(2);
    channels[1].ready();
    channels[1].fail();
    vi.advanceTimersByTime(1000);
    expect(client.join).toHaveBeenCalledTimes(3);
  });
  it("비활성 탭과 정리된 화면에서는 재시도하지 않는다", () => {
    stop = trackHospitalPresence(client, 12);
    channels[0].fail();
    setVisibility("hidden");
    vi.advanceTimersByTime(30000);
    expect(client.join).toHaveBeenCalledTimes(1);
    setVisibility("visible");
    stop();
    channels[1].fail();
    window.dispatchEvent(new Event("focus"));
    vi.advanceTimersByTime(30000);
    expect(client.join).toHaveBeenCalledTimes(2);
  });
  it("페이지 복원 시 재접속하며 이전 채널의 늦은 오류는 무시한다", () => {
    stop = trackHospitalPresence(client, 12);
    window.dispatchEvent(new Event("pagehide"));
    window.dispatchEvent(new Event("pageshow"));
    expect(client.join).toHaveBeenCalledTimes(2);
    channels[0].fail();
    vi.advanceTimersByTime(30000);
    expect(client.join).toHaveBeenCalledTimes(2);
  });
});
