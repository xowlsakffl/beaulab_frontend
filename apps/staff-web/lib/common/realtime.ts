import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { ApiRequestCanceledError, getWebSessionRevision } from "@beaulab/api-client/web";

/**
 * Reverb 연결을 앱당 한 번만 만든다.
 *
 * 채널 인가는 `/api/v1/staff/broadcasting/auth`로 간다. 공용 `/broadcasting/auth`는
 * actor:user 전용이라 직원 세션으로는 통하지 않는다.
 *
 * 로그인과 같은 Next rewrite 경로로 쿠키와 CSRF 토큰을 전달한다.
 */

type EchoClient = Echo<"reverb">;

const STAFF_BASE = "/api/v1/staff";

let client: EchoClient | null = null;
let csrfToken: string | null = null;
let csrfRevision = -1;

async function ensureCsrfToken(): Promise<string> {
  const revision = getWebSessionRevision("staff");
  if (csrfToken && csrfRevision === revision) return csrfToken;

  const response = await fetch(`${STAFF_BASE}/auth/csrf`, {
    credentials: "include",
    cache: "no-store",
    referrerPolicy: "strict-origin",
    headers: { Accept: "application/json", "X-Beaulab-Client": "web" },
    signal: AbortSignal.timeout(15_000),
  });

  const payload = (await response.json()) as { data?: { csrf_token?: string } };
  if (getWebSessionRevision("staff") !== revision) throw new ApiRequestCanceledError();
  const token = payload.data?.csrf_token;
  if (!response.ok || !token) throw new Error("CSRF 토큰을 받지 못했습니다.");

  csrfToken = token;
  csrfRevision = revision;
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

  client = new Echo<"reverb">({
    broadcaster: "reverb",
    Pusher,
    key: config.key,
    wsHost: config.host,
    wsPort: config.port,
    wssPort: config.port,
    forceTLS: config.scheme === "https",
    enabledTransports: ["ws", "wss"],
    authorizer: (channel: { name: string }) => ({
      authorize(socketId: string, callback: (error: Error | null, data: { auth: string } | null) => void): void {
        const revision = getWebSessionRevision("staff");
        void (async () => {
          try {
            const token = await ensureCsrfToken();
            if (getWebSessionRevision("staff") !== revision) throw new ApiRequestCanceledError();
            const response = await fetch(`${STAFF_BASE}/broadcasting/auth`, {
              method: "POST",
              credentials: "include",
              cache: "no-store",
              referrerPolicy: "strict-origin",
              headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "X-Beaulab-Client": "web",
                "X-CSRF-TOKEN": token,
              },
              body: JSON.stringify({ socket_id: socketId, channel_name: channel.name }),
              signal: AbortSignal.timeout(15_000),
            });
            if (getWebSessionRevision("staff") !== revision) throw new ApiRequestCanceledError();

            if (!response.ok) {
              // 토큰이 만료됐을 수 있다. 다음 시도에서 다시 받아 온다.
              csrfToken = null;
              throw new Error(`채널 인가에 실패했습니다 (${response.status})`);
            }

            const payload = (await response.json()) as { auth: string };
            if (getWebSessionRevision("staff") !== revision) throw new ApiRequestCanceledError();
            callback(null, payload);
          } catch (error) {
            callback(error instanceof Error ? error : new Error("채널 인가에 실패했습니다."), null);
          }
        })();
      },
    }),
  });

  return client;
}
