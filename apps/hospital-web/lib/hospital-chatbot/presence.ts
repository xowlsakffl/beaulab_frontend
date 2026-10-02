type PresenceClient = {
  join: (name: string) => {
    subscribed: (callback: () => void) => unknown;
    error: (callback: () => void) => unknown;
  };
  leave: (name: string) => void;
};

/** 인증 실패를 접속 완료로 취급하지 않고 활성 탭에서만 재시도한다. */
export function trackHospitalPresence(client: PresenceClient, hospitalId: number): () => void {
  const name = `hospital-chatbot.presence.${hospitalId}`;
  let joined = false;
  let disposed = false;
  let generation = 0;
  let failures = 0;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const leave = () => {
    generation += 1;
    clearTimeout(retry);
    if (joined) client.leave(name);
    joined = false;
  };
  const sync = () => {
    if (disposed) return;
    if (document.visibilityState !== "visible") {
      leave();
      return;
    }
    if (joined) return;
    clearTimeout(retry);
    const current = ++generation;
    joined = true;
    const channel = client.join(name);
    channel.subscribed(() => {
      if (!disposed && generation === current) failures = 0;
    });
    channel.error(() => {
      if (disposed || generation !== current) return;
      leave();
      if (document.visibilityState === "visible") {
        retry = setTimeout(sync, Math.min(1000 * 2 ** Math.min(failures++, 5), 30000));
      }
    });
  };
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("focus", sync);
  window.addEventListener("online", sync);
  window.addEventListener("pageshow", sync);
  window.addEventListener("pagehide", leave);
  sync();
  return () => {
    disposed = true;
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("focus", sync);
    window.removeEventListener("online", sync);
    window.removeEventListener("pageshow", sync);
    window.removeEventListener("pagehide", leave);
    leave();
  };
}
