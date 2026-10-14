import { createClient, type ApiUnauthorizedContext } from "@beaulab/api-client/web";
import { sessionStorage } from "@beaulab/auth";
import type { ApiResponse } from "@beaulab/types";
import { STAFF_ACCESS_DENIED_EVENT, type StaffAccessDenied } from "@/lib/common/auth/access-denied";
import { invalidateListDataCache } from "@/lib/common/list-data-cache";
import { invalidateRequestCaches } from "@/lib/common/request-cache";
import { getMutationEffects } from "@/lib/common/mutation-effects";

export { isApiRequestCanceledError } from "@beaulab/api-client/web";

export const NAVIGATION_BADGE_REFRESH_EVENT = "staff:navigation-badges:refresh";

let isRedirectingToLogin = false;

function dispatchNavigationBadgeRefresh() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(NAVIGATION_BADGE_REFRESH_EVENT));
}

function wrapMutation<Args extends [string, ...unknown[]], Result extends { success?: boolean }>(
  request: (...args: Args) => Promise<Result>,
) {
  return async (...args: Args): Promise<Result> => {
    const response = await request(...args);

    if (response.success) {
      const effects = getMutationEffects(args[0]);
      if (effects.scopes === undefined || effects.scopes.length > 0) {
        invalidateListDataCache(effects.scopes);
        invalidateRequestCaches(effects.scopes);
      }
      if (effects.navigationBadges) dispatchNavigationBadgeRefresh();
    }

    return response;
  };
}

function redirectToLoginAfterUnauthorized(context: ApiUnauthorizedContext) {
  if (typeof window === "undefined" || isRedirectingToLogin) return;

  sessionStorage.clear(context.actor);
  invalidateListDataCache();
  invalidateRequestCaches();

  if (window.location.pathname === "/login") return;

  isRedirectingToLogin = true;

  const currentPath = `${window.location.pathname}${window.location.search}`;
  const next = currentPath ? `?next=${encodeURIComponent(currentPath)}` : "";

  window.location.replace(`/login${next}`);
}

const staffApi = createClient({
  baseURL: "/api/v1/staff",
  actor: "staff",
  onUnauthorized: redirectToLoginAfterUnauthorized,
});

function wrapAccessCheck<
  Args extends [string, ...unknown[]],
  Result extends ApiResponse<unknown> | { payload: ApiResponse<unknown> },
>(request: (...args: Args) => Promise<Result>, method: string | ((args: Args) => string)) {
  return async (...args: Args): Promise<Result> => {
    const pagePath = typeof window === "undefined" ? null : window.location.pathname;
    const session = sessionStorage.get("staff");
    const result = await request(...args);
    const payload: ApiResponse<unknown> = "success" in result ? result : result.payload;
    if (
      pagePath &&
      session &&
      session === sessionStorage.get("staff") &&
      window.location.pathname === pagePath &&
      !args[0].startsWith("/auth/") &&
      args[0] !== "/profile" &&
      !payload.success &&
      payload.error.code === "FORBIDDEN"
    ) {
      window.dispatchEvent(
        new CustomEvent<StaffAccessDenied>(STAFF_ACCESS_DENIED_EVENT, {
          detail: { pagePath, apiPath: args[0], method: typeof method === "string" ? method : method(args) },
        }),
      );
    }
    return result;
  };
}

export const api: typeof staffApi = {
  ...staffApi,
  get: wrapAccessCheck(staffApi.get, "GET") as typeof staffApi.get,
  post: wrapAccessCheck(wrapMutation(staffApi.post), "POST") as typeof staffApi.post,
  put: wrapAccessCheck(wrapMutation(staffApi.put), "PUT") as typeof staffApi.put,
  patch: wrapAccessCheck(wrapMutation(staffApi.patch), "PATCH") as typeof staffApi.patch,
  delete: wrapAccessCheck(wrapMutation(staffApi.delete), "DELETE") as typeof staffApi.delete,
  raw: wrapAccessCheck(staffApi.raw, (args) => (args[1]?.method ?? "GET").toUpperCase()) as typeof staffApi.raw,
  rawWithResponse: wrapAccessCheck(staffApi.rawWithResponse, (args) =>
    (args[1]?.method ?? "GET").toUpperCase(),
  ) as typeof staffApi.rawWithResponse,
};

function parseContentDispositionFileName(headerValue: string | null): string | null {
  if (!headerValue) return null;

  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }

  const quotedMatch = headerValue.match(/filename="([^"]+)"/i);
  if (quotedMatch?.[1]) {
    return quotedMatch[1];
  }

  const plainMatch = headerValue.match(/filename=([^;]+)/i);
  return plainMatch?.[1]?.trim() ?? null;
}

export async function downloadFile(pathOrUrl: string, fallbackFileName?: string): Promise<void> {
  const baseURL = "/api/v1/staff";
  const url = /^(?:https?:\/\/|blob:|data:)/i.test(pathOrUrl)
    ? pathOrUrl
    : `${baseURL}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;

  const headers = new Headers();
  headers.set("Accept", "application/json");
  const target = new URL(url, window.location.origin);
  const isApi = target.origin === window.location.origin && target.pathname.startsWith(`${baseURL}/`);
  if (isApi) headers.set("X-Beaulab-Client", "web");

  const response = await fetch(url, {
    method: "GET",
    headers,
    credentials: isApi ? "include" : "omit",
    cache: "no-store",
    referrerPolicy: "strict-origin",
  });

  if (isApi && response.status === 401) {
    redirectToLoginAfterUnauthorized({
      actor: "staff",
      path: pathOrUrl,
      url,
      status: response.status,
      response,
      payload: {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "인증이 필요합니다.",
        },
        traceId: response.headers.get("X-Request-Id"),
      },
    });
    throw new Error("인증이 필요합니다.");
  }

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      let errorMessage: string | null = null;

      try {
        const payload = (await response.json()) as { error?: { message?: string } };
        errorMessage = payload.error?.message?.trim() || null;
      } catch {
        errorMessage = null;
      }

      if (errorMessage) {
        throw new Error(errorMessage);
      }
    }

    throw new Error(`Download failed with status ${response.status}`);
  }

  const blob = await response.blob();
  const objectUrl = window.URL.createObjectURL(blob);
  const contentDisposition = response.headers.get("content-disposition");
  const resolvedFileName =
    parseContentDispositionFileName(contentDisposition) ||
    fallbackFileName ||
    url.split("?")[0].split("/").filter(Boolean).pop() ||
    "download";

  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = resolvedFileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 0);
}
