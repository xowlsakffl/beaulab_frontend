import { createWebSession } from "@beaulab/api-client/web";
import { sessionStorage } from "@beaulab/auth";
import type { StaffSession } from "@beaulab/types";
import { api } from "@/lib/common/api";
import { invalidateListDataCache } from "@/lib/common/list-data-cache";
import { invalidateRequestCaches } from "@/lib/common/request-cache";
import {
  isLoginChallenge,
  isStaffLoginResponse,
  securityError,
  type LoginChallenge,
  type StaffLoginResponse,
} from "@/lib/account-staff/security";

const staffSession = createWebSession(api, "staff");

export async function login(
  payload: { nickname: string; password: string },
  onChallenge: (challenge: LoginChallenge) => Promise<StaffLoginResponse>,
) {
  let session;
  try {
    session = await staffSession.login(payload, async (data) => {
      if (isLoginChallenge(data)) {
        if (data.method !== "totp" || !/^[A-Za-z0-9_-]{43}$/.test(data.challenge_id))
          throw new Error("지원하지 않는 인증 요청입니다. 다시 로그인해 주세요.");
        const completed = await onChallenge(data);
        if (!isStaffLoginResponse(completed)) throw new Error("로그인 인증을 완료하지 못했습니다.");
        return completed;
      }
      if (!isStaffLoginResponse(data)) throw new Error("계정 정보를 확인하지 못했습니다.");
      return data;
    });
  } catch (error) {
    throw new Error(securityError(error));
  }
  invalidateListDataCache();
  invalidateRequestCaches();
  return session;
}

export const getSession = staffSession.get;
export const ensureSession = staffSession.ensure;

const SESSION_UPDATED_EVENT = "beaulab:staff-session-updated";
let permissionRefresh: Promise<StaffSession | null> | null = null;
let lastPermissionRefresh = 0;

export async function refreshStaffSession(force = false): Promise<StaffSession | null> {
  const expected = getSession();
  if (!expected) return null;
  if (permissionRefresh) return permissionRefresh;
  if (!force && Date.now() - lastPermissionRefresh < 30_000) return expected;
  permissionRefresh = (async () => {
    const response = await api.get<{ profile: StaffSession["profile"]; roles: string[]; permissions: string[] }>(
      "/profile",
    );
    // 로그아웃·계정 전환·프로필 수정 이후 도착한 응답으로 새 세션을 덮어쓰지 않는다.
    if (getSession() !== expected) return getSession();
    if (!response.success) throw new Error(response.error.message);
    const next: StaffSession = {
      actor: "staff",
      profile: response.data.profile,
      auth: { roles: response.data.roles, permissions: response.data.permissions },
    };
    lastPermissionRefresh = Date.now();
    if (JSON.stringify(expected) !== JSON.stringify(next)) {
      invalidateListDataCache();
      invalidateRequestCaches();
      updateStaffSession(next);
    }
    return getSession();
  })().finally(() => {
    permissionRefresh = null;
  });
  return permissionRefresh;
}

export function updateStaffSession(session: StaffSession): boolean {
  const current = getSession();
  if (!current || String(current.profile.id) !== String(session.profile.id)) return false;
  sessionStorage.set("staff", session);
  window.dispatchEvent(new Event(SESSION_UPDATED_EVENT));
  return true;
}

export function subscribeStaffSession(onChange: () => void): () => void {
  window.addEventListener(SESSION_UPDATED_EVENT, onChange);
  return () => window.removeEventListener(SESSION_UPDATED_EVENT, onChange);
}

export function clearLocalSession() {
  lastPermissionRefresh = 0;
  sessionStorage.clear("staff");
  invalidateListDataCache();
  invalidateRequestCaches();
}

export async function logout(): Promise<void> {
  await staffSession.logout();
  clearLocalSession();
}
