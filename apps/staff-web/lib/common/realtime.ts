import Echo from "laravel-echo";
import Pusher from "pusher-js";

/**
 * Reverb 연결을 앱당 한 번만 만든다.
 *
 * 채널 인가는 `/api/v1/staff/broadcasting/auth`로 간다. 공용 `/broadcasting/auth`는
 * actor:user 전용이라 직원 세션으로는 통하지 않는다.
 *
 * staff-web은 API와 오리진이 다르므로 인가 요청에 쿠키와 CSRF 토큰을 직접 실어야 한다.
 * api-client와 같은 방식(`/auth/csrf` → `X-CSRF-TOKEN`)을 쓴다.
 */

type EchoClient = InstanceType<typeof Echo>;

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";
const STAFF_BASE = `${API_BASE}/api/v1/staff`;

let client: EchoClient | null = null;
let csrfToken: string | null = null;

async function ensureCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;

  const response = await fetch(`${STAFF_BASE}/auth/csrf`, {
    credentials: "include",
    headers: { Accept: "application/json", "X-Beaulab-Client": "web" },
  });

  const payload = (await response.json()) as { data?: { csrf_token?: string } };
  const token = payload.data?.csrf_token;
  if (!response.ok || !token) throw new Error("CSRF 토큰을 받지 못했습니다.");

  csrfToken = token;
  return token;
}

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
    authorizer: (channel: { name: string }) => ({
      authorize(
        socketId: string,
        callback: (error: Error | null, data: { auth: string } | null) => void,
      ): void {
        void (async () => {
          try {
            const token = await ensureCsrfToken();
            const response = await fetch(`${STAFF_BASE}/broadcasting/auth`, {
              method: "POST",
              credentials: "include",
              headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "X-Beaulab-Client": "web",
                "X-CSRF-TOKEN": token,
              },
              body: JSON.stringify({ socket_id: socketId, channel_name: channel.name }),
            });

            if (!response.ok) {
              // 토큰이 만료됐을 수 있다. 다음 시도에서 다시 받아 온다.
              csrfToken = null;
              throw new Error(`채널 인가에 실패했습니다 (${response.status})`);
            }

            callback(null, (await response.json()) as { auth: string });
          } catch (error) {
            callback(error instanceof Error ? error : new Error("채널 인가에 실패했습니다."), null);
          }
        })();
      },
    }),
  });

  return client;
}
