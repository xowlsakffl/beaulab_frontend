import {
  broadcastAuthChange,
  clearLegacyAuthStorage,
  getSessionTiming,
  sessionStorage,
  setSessionTiming,
  subscribeAuthChange,
  type SessionTiming,
} from "@beaulab/auth";
import type { ActorAuthorization, ActorSessionMap, ActorType } from "@beaulab/types";
import { isApiRequestCanceledError, type createClient } from "./client";

type Client = ReturnType<typeof createClient>;
type ProfileResponse<A extends ActorType> = {
  profile: ActorSessionMap[A]["profile"];
  roles?: string[];
  permissions?: string[];
  auth?: Partial<ActorAuthorization>;
};

export type WebLoginResponse<A extends ActorType> = Partial<Record<A, ActorSessionMap[A]["profile"]>> &
  Omit<ProfileResponse<A>, "profile"> & { session: SessionTiming };

export function getWebSessionRevision(actor: ActorType): number {
  return sessionStorage.revision(actor);
}

export function createWebSession<A extends ActorType>(client: Client, actor: A) {
  type LoginResponse = WebLoginResponse<A>;
  let pending: { revision: number; promise: Promise<ActorSessionMap[A] | null> } | null = null;
  let authChange: Promise<unknown> | null = null;
  function changeAuth<T>(action: () => Promise<T>): Promise<T> {
    if (authChange) return Promise.reject(new Error("로그인 상태 변경 중입니다. 잠시 후 다시 시도해 주세요."));
    sessionStorage.invalidate(actor);
    const task = action().finally(() => {
      if (authChange === task) authChange = null;
    });
    authChange = task;
    return task;
  }
  function save(data: ProfileResponse<A>): ActorSessionMap[A] {
    const session = {
      actor,
      profile: data.profile,
      auth: data.auth ?? { roles: data.roles ?? [], permissions: data.permissions ?? [] },
    } as ActorSessionMap[A];
    sessionStorage.set(actor, session);
    return session;
  }
  async function restore(): Promise<ActorSessionMap[A] | null> {
    const revision = sessionStorage.revision(actor);
    try {
      const response = await client.rawWithResponse<ProfileResponse<A>>("/profile", { skipUnauthorizedHandler: true });
      if (revision !== sessionStorage.revision(actor)) return sessionStorage.get(actor);
      if (response.response.status === 401) {
        sessionStorage.clear(actor);
        return null;
      }
      if (!response.payload.success)
        throw new Error(response.payload.error.message || "로그인 정보를 확인하지 못했습니다. 다시 시도해 주세요.");
      if (!response.payload.data) throw new Error("로그인 정보를 확인하지 못했습니다. 다시 시도해 주세요.");
      return save(response.payload.data);
    } catch (error) {
      if (revision !== sessionStorage.revision(actor)) return sessionStorage.get(actor);
      throw error;
    }
  }
  return {
    get: () => sessionStorage.get(actor),
    async ensure(forceRefresh = false): Promise<ActorSessionMap[A] | null> {
      if (authChange) await authChange.catch(() => undefined);
      clearLegacyAuthStorage(actor);
      const cached = sessionStorage.get(actor);
      if (cached && !forceRefresh) return cached;
      const revision = sessionStorage.revision(actor);
      if (!pending || pending.revision !== revision) {
        const promise = restore().finally(() => {
          if (pending?.promise === promise) pending = null;
        });
        pending = { revision, promise };
      }
      return pending.promise;
    },
    async login(
      credentials: { nickname?: string; email?: string; password: string },
      continueLogin?: (data: unknown) => Promise<LoginResponse>,
    ): Promise<ActorSessionMap[A]> {
      return changeAuth(async () => {
        const revision = sessionStorage.revision(actor);
        const response = await client.post<LoginResponse>("/auth/login", credentials, undefined, {
          skipUnauthorizedHandler: true,
        });
        if (!response.success || !response.data) throw response;
        const data = continueLogin ? await continueLogin(response.data) : response.data;
        if (sessionStorage.revision(actor) !== revision)
          throw new Error("로그인 상태가 변경되었습니다. 다시 시도해 주세요.");
        const profile = data[actor];
        if (!profile) throw new Error("계정 정보를 확인하지 못했습니다.");
        sessionStorage.clear(actor);
        setSessionTiming(actor, data.session);
        const session = save({ ...data, profile });
        broadcastAuthChange(actor);
        return session;
      });
    },
    async logout(): Promise<void> {
      return changeAuth(async () => {
        const response = await client.rawWithResponse("/auth/logout", {
          method: "POST",
          skipUnauthorizedHandler: true,
        });
        if (!response.payload.success && response.response.status !== 401) {
          if (response.response.status !== 419) throw response.payload;
          const status = await client.rawWithResponse("/auth/session", { skipUnauthorizedHandler: true });
          if (status.response.status !== 401) throw response.payload;
        }
        sessionStorage.clear(actor);
        broadcastAuthChange(actor);
      });
    },
  };
}

export function monitorWebSession(
  client: Client,
  actor: ActorType,
  callbacks: {
    onExpired: () => void;
    onChanged: () => void;
    onWarning?: (seconds: number) => void;
    onError?: (error: unknown) => void;
  },
): () => void {
  let lastActivitySent = 0;
  let lastVerification = 0;
  let checking = false;
  let disposed = false;
  const verify = async (activity: boolean) => {
    if (checking || disposed) return;
    checking = true;
    const revision = sessionStorage.revision(actor);
    try {
      const result = await client.rawWithResponse("/auth/" + (activity ? "activity" : "session"), {
        method: activity ? "POST" : "GET",
        skipUnauthorizedHandler: true,
      });
      if (disposed || sessionStorage.revision(actor) !== revision) return;
      if (result.response.status === 401) {
        sessionStorage.clear(actor);
        callbacks.onExpired();
      } else if (!result.payload.success) callbacks.onError?.(result.payload);
    } catch (error) {
      if (!disposed && !isApiRequestCanceledError(error)) callbacks.onError?.(error);
    } finally {
      checking = false;
    }
  };
  const activity = (event: Event) => {
    if (!event.isTrusted || document.visibilityState !== "visible") return;
    if (Date.now() - lastActivitySent < 60_000) return;
    lastActivitySent = Date.now();
    void verify(true);
  };
  const check = () => {
    const timing = getSessionTiming(actor);
    if (!timing) return;
    const remaining = Math.ceil(Math.min(timing.expires_at, timing.idle_expires_at) - Date.now() / 1000);
    callbacks.onWarning?.(remaining > 0 && remaining <= 120 ? remaining : 0);
    if (remaining <= 0 && Date.now() - lastVerification > 30_000) {
      lastVerification = Date.now();
      void verify(false);
    }
  };
  const focus = () => {
    void verify(false);
  };
  for (const event of ["pointerdown", "keydown", "input", "scroll"])
    document.addEventListener(event, activity, { capture: true, passive: true });
  window.addEventListener("focus", focus);
  const unsubscribe = subscribeAuthChange(actor, callbacks.onChanged);
  const interval = window.setInterval(check, 5_000);
  return () => {
    disposed = true;
    clearInterval(interval);
    unsubscribe();
    window.removeEventListener("focus", focus);
    for (const event of ["pointerdown", "keydown", "input", "scroll"])
      document.removeEventListener(event, activity, true);
  };
}
