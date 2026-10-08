import { createWebSession } from "@beaulab/api-client/web";
import { sessionStorage } from "@beaulab/auth";
import type { StaffSession } from "@beaulab/types";
import { api } from "@/lib/common/api";
import { invalidateListDataCache } from "@/lib/common/list-data-cache";
import { invalidateRequestCaches } from "@/lib/common/request-cache";
import { clearNavigationBadgesCache, fetchNavigationBadges } from "@/lib/common/navigation-badges";

const staffSession = createWebSession(api, "staff");

export async function login(payload: { nickname: string; password: string }) {
  const session = await staffSession.login(payload);
  clearNavigationBadgesCache();
  invalidateListDataCache();
  invalidateRequestCaches();
  void fetchNavigationBadges(session.profile.id);
  return session;
}

export const getSession = staffSession.get;
export const ensureSession = staffSession.ensure;

const SESSION_UPDATED_EVENT = "beaulab:staff-session-updated";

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
  sessionStorage.clear("staff");
  clearNavigationBadgesCache();
  invalidateListDataCache();
  invalidateRequestCaches();
}

export async function logout(): Promise<void> {
  await staffSession.logout();
  clearLocalSession();
}
