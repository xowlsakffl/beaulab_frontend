import Echo from "laravel-echo";
import Pusher from "pusher-js";

/**
 * Reverb 연결을 앱당 한 번만 만든다.
 *
 * 채널 인가는 `/api/v1/hospital/broadcasting/auth`로 간다. 공용 `/broadcasting/auth`는
 * actor:user 전용이라 병원 세션으로는 통하지 않는다. Next rewrite를 거치므로
 * 같은 오리진이고 세션 쿠키가 그대로 실린다.
 */

type EchoClient = InstanceType<typeof Echo>;

let client: EchoClient | null = null;

function reverbConfig() {
  const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY;
  if (!key) return null;

  return {
    key,
    host: process.env.NEXT_PUBLIC_REVERB_HOST || window.location.hostname,
    port: Number(process.env.NEXT_PUBLIC_REVERB_PORT || 8080),
    scheme: process.env.NEXT_PUBLIC_REVERB_SCHEME || "http",
  };
}

/**
 * Reverb가 설정되지 않은 환경에서는 null을 돌려준다.
 * 호출하는 쪽은 실시간 없이도 동작해야 한다. 지금은 폴링이 그 역할을 한다.
 */
export function realtime(): EchoClient | null {
  if (typeof window === "undefined") return null;
  if (client) return client;

  const config = reverbConfig();
  if (!config) return null;

  client = new Echo({
    broadcaster: "reverb",
    Pusher,
    key: config.key,
    wsHost: config.host,
    wsPort: config.port,
    wssPort: config.port,
    forceTLS: config.scheme === "https",
    enabledTransports: ["ws", "wss"],
    authEndpoint: "/api/v1/hospital/broadcasting/auth",
  });

  return client;
}
