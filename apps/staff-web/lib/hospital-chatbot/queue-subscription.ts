import { realtime } from "@/lib/common/realtime";
import { watchSubscription } from "./realtime-subscription";

type Listener = { changed: () => void; ready?: (ready: boolean) => void };
const listeners = new Set<Listener>();
let disconnect: (() => void) | null = null;
let connected = false;

/** 사이드바와 상담 목록이 같은 채널을 공유하고 마지막 사용자가 나갈 때만 해제한다. */
export function subscribeHospitalChatbotQueue(changed: () => void, ready?: (ready: boolean) => void) {
  const listener = { changed, ready };
  listeners.add(listener);
  if (!disconnect) {
    const echo = realtime();
    if (echo) {
      const name = "hospital-chatbot.queue";
      const channel = echo.private(name).listen(".hospital-chatbot.queue.changed", () => {
        listeners.forEach((item) => item.changed());
      });
      const stop = watchSubscription(echo.connector.pusher.connection, channel, (value) => {
        connected = value;
        listeners.forEach((item) => { item.ready?.(value); if (value) item.changed(); });
      });
      disconnect = () => { stop(); echo.leave(name); };
    }
  }
  ready?.(connected);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      disconnect?.();
      disconnect = null;
      connected = false;
    }
  };
}
