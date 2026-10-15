"use client";

import { Fragment, ReactNode, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { hasPermission, hasAnyPermission } from "@beaulab/auth";
import { ensureSession, getSession, refreshStaffSession, subscribeStaffSession } from "@/lib/common/auth/session";
import {
  ACCESS_DENIED_PATH,
  STAFF_ACCESS_DENIED_EVENT,
  isPageAccessDenied,
  type StaffAccessDenied,
} from "@/lib/common/auth/access-denied";
import { usePathname, useRouter } from "next/navigation";
import { StaffSession } from "@beaulab/types";
import { SpinnerBlock } from "@beaulab/ui-admin";
import {
  ADMIN_ROUTE_PERMISSION_RULES,
  canAccessRoute,
  resolveRoutePermissionRule,
} from "@/lib/common/routing/route-permissions";
import { LoadErrorState } from "@/components/common/LoadErrorState";
import { buildLoginRedirectPath } from "@/lib/common/navigation/safe-login-path";

type GuardProps = {
  children: ReactNode;
  requiredPermissions?: string[];
  unauthorizedRedirectPath?: string;
};

export function Guard(props: GuardProps) {
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [deniedPath, setDeniedPath] = useState<string | null>(null);
  const [{ session, isChecking }, setGuardState] = useState<{
    session: StaffSession | null;
    isChecking: boolean;
  }>({
    session: null,
    isChecking: true,
  });

  const router = useRouter();
  const pathname = usePathname();
  if (deniedPath !== null && deniedPath !== pathname) setDeniedPath(null);

  useEffect(
    () =>
      subscribeStaffSession(() => {
        setLoadError(null);
        setGuardState({ session: getSession(), isChecking: false });
      }),
    [],
  );

  const routePermissionRule = useMemo(
    () => resolveRoutePermissionRule(pathname, ADMIN_ROUTE_PERMISSION_RULES),
    [pathname],
  );
  const requiredPermissions =
    props.requiredPermissions && props.requiredPermissions.length > 0
      ? props.requiredPermissions
      : routePermissionRule?.requiredPermissions;
  const canAccess = Boolean(
    session &&
    requiredPermissions &&
    canAccessRoute(session.auth?.permissions ?? [], {
      path: pathname,
      requiredPermissions,
      allPermissions: routePermissionRule?.allPermissions,
    }),
  );

  useEffect(() => {
    let isMounted = true;

    const authorize = async () => {
      const resolvedSession = session ?? getSession() ?? (await ensureSession());

      if (!isMounted) return;
      setLoadError(null);

      if (!resolvedSession) {
        router.replace(
          buildLoginRedirectPath(`${window.location.pathname}${window.location.search}${window.location.hash}`),
        );
        setGuardState({ session: null, isChecking: false });
        return;
      }

      if (!requiredPermissions) {
        router.replace(props.unauthorizedRedirectPath ?? "/error-404");
        setGuardState({ session: resolvedSession, isChecking: false });
        return;
      }

      if (
        !canAccessRoute(resolvedSession.auth?.permissions ?? [], {
          path: pathname,
          requiredPermissions,
          allPermissions: routePermissionRule?.allPermissions,
        })
      ) {
        router.replace(props.unauthorizedRedirectPath ?? ACCESS_DENIED_PATH);
        setGuardState({ session: resolvedSession, isChecking: false });
        return;
      }

      if (session !== resolvedSession || isChecking) {
        setGuardState({ session: resolvedSession, isChecking: false });
      }
    };

    void authorize().catch((error: unknown) => {
      if (isMounted) setLoadError(error instanceof Error ? error.message : "로그인 정보를 확인하지 못했습니다.");
    });

    return () => {
      isMounted = false;
    };
  }, [
    isChecking,
    pathname,
    props.unauthorizedRedirectPath,
    requiredPermissions,
    routePermissionRule,
    retryAttempt,
    router,
    session,
  ]);

  useEffect(() => {
    let active = true;
    const onDenied = (event: Event) => {
      const detail = (event as CustomEvent<StaffAccessDenied>).detail;
      if (detail.pagePath !== pathname) return;
      const pageDenied = isPageAccessDenied(detail);
      if (pageDenied) setDeniedPath(pathname);
      void refreshStaffSession(true)
        .catch(() => null)
        .finally(() => {
          if (active && pageDenied) router.replace(ACCESS_DENIED_PATH);
        });
    };
    const refreshPermissions = () => {
      if (document.visibilityState === "visible") void refreshStaffSession().catch(() => undefined);
    };
    refreshPermissions();
    window.addEventListener(STAFF_ACCESS_DENIED_EVENT, onDenied);
    window.addEventListener("focus", refreshPermissions);
    const timer = window.setInterval(refreshPermissions, 60_000);
    return () => {
      active = false;
      window.removeEventListener(STAFF_ACCESS_DENIED_EVENT, onDenied);
      window.removeEventListener("focus", refreshPermissions);
      window.clearInterval(timer);
    };
  }, [pathname, router]);

  if (loadError)
    return (
      <LoadErrorState
        title="로그인 확인 실패"
        message={loadError}
        onRetry={() => {
          setLoadError(null);
          setRetryAttempt((attempt) => attempt + 1);
        }}
      />
    );
  if (isChecking) {
    return <SpinnerBlock className="min-h-dvh bg-gray-50" spinnerClassName="size-10" label="관리자 확인 중" />;
  }
  if (!session) return null;
  if (!canAccess) return null;
  if (deniedPath === pathname) return null;

  return (
    <Fragment key={`${session.profile.id}:${[...(session.auth?.permissions ?? [])].sort().join("|")}`}>
      {props.children}
    </Fragment>
  );
}

export function Can(props: { permission: string; children: ReactNode }) {
  const session = useSyncExternalStore(subscribeStaffSession, getSession, () => null);
  if (!session?.auth) return null;
  return hasPermission(session.auth, props.permission) ? props.children : null;
}

export function CanAny(props: { permissions: string[]; children: ReactNode }) {
  const session = useSyncExternalStore(subscribeStaffSession, getSession, () => null);
  if (!session?.auth) return null;
  return hasAnyPermission(session.auth, props.permissions) ? props.children : null;
}
