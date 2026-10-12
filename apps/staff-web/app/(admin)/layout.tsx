"use client";

import Image from "next/image";
import React, { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Guard } from "@/components/common/guard";
import { NAVIGATION_BADGE_REFRESH_EVENT } from "@/lib/common/api";
import { subscribeHospitalChatbotQueue } from "@/lib/hospital-chatbot/queue-subscription";
import { getSession, logout, subscribeStaffSession } from "@/lib/common/auth/session";
import {
  fetchNavigationBadges,
  getCachedNavigationBadges,
  type NavigationBadgeMap,
} from "@/lib/common/navigation-badges";
import {
  buildStaffSidebarMenus,
  hasStaffSidebarItems,
  mergeStaffSidebarMenu,
  resolveStaffSidebarDomain,
  STAFF_SIDEBAR_DOMAIN_OPTIONS,
  type StaffSidebarDomain,
} from "@/components/common/sidebar-menu";
import { AppHeader, AppSidebar, useGlobalAlert } from "@beaulab/ui-admin";
import { WebSessionMonitor } from "@/components/common/WebSessionMonitor";
import { resolveAdminPageByPath } from "@/lib/common/routing/admin-pages";
import { PageHeaderExtraProvider } from "@/lib/common/routing/page-header-extra";
import { NotificationProvider } from "@/components/notification/NotificationProvider";
import { NotificationDropdown } from "@/components/notification/NotificationDropdown";

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <Guard>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </Guard>
  );
}

function AdminLayoutInner({ children }: AdminLayoutProps) {
  const { showAlert } = useGlobalAlert();
  const signingOut = React.useRef(false);
  const router = useRouter();
  const pathname = usePathname();
  const session = React.useSyncExternalStore(subscribeStaffSession, getSession, () => null);
  const permissions = React.useMemo(() => session?.auth?.permissions ?? [], [session]);
  const sidebarMenus = React.useMemo(() => buildStaffSidebarMenus(permissions), [permissions]);
  const availableDomains = React.useMemo(
    () => STAFF_SIDEBAR_DOMAIN_OPTIONS.filter(({ key }) => hasStaffSidebarItems(sidebarMenus.domainMenus[key])),
    [sidebarMenus],
  );
  const [activeDomain, setActiveDomain] = React.useState<StaffSidebarDomain>(() => {
    const resolvedDomain = resolveStaffSidebarDomain(pathname);
    if (resolvedDomain && hasStaffSidebarItems(sidebarMenus.domainMenus[resolvedDomain])) {
      return resolvedDomain;
    }

    return availableDomains[0]?.key ?? "hospital";
  });
  const menuByActor = React.useMemo(
    () => mergeStaffSidebarMenu(sidebarMenus, activeDomain),
    [activeDomain, sidebarMenus],
  );
  const brandHref = React.useMemo(
    () => resolveFirstSidebarPath(menuByActor) ?? "/admin-settings/profile",
    [menuByActor],
  );
  const profile = session?.profile;
  const displayName = profile?.name || profile?.nickname || "뷰랩 관리자";
  const subtitle = profile?.nickname ? `아이디 ${profile.nickname}` : "스태프 관리자";
  const description = profile?.email ?? "권한 기반으로 접근이 제어됩니다.";
  const headerTitle = resolveHeaderPageTitle(pathname, activeDomain, menuByActor);
  const [pageHeaderExtra, setPageHeaderExtra] = React.useState<ReactNode | null>(null);

  React.useEffect(() => {
    document.documentElement.classList.add("admin-shell-scroll-lock");
    document.body.classList.add("admin-shell-scroll-lock");

    return () => {
      document.documentElement.classList.remove("admin-shell-scroll-lock");
      document.body.classList.remove("admin-shell-scroll-lock");
    };
  }, []);

  const handleSignOut = async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch {
      showAlert({ variant: "error", title: "로그아웃 실패", message: "로그아웃하지 못했습니다. 다시 시도해 주세요." });
    } finally {
      signingOut.current = false;
    }
  };

  React.useEffect(() => {
    if (availableDomains.length === 0) {
      return;
    }

    const resolvedDomain = resolveStaffSidebarDomain(pathname);
    if (resolvedDomain && hasStaffSidebarItems(sidebarMenus.domainMenus[resolvedDomain])) {
      setActiveDomain(resolvedDomain);
    }
  }, [availableDomains, pathname, sidebarMenus]);

  React.useEffect(() => {
    if (availableDomains.length === 0) {
      return;
    }

    if (!availableDomains.some(({ key }) => key === activeDomain)) {
      setActiveDomain(availableDomains[0].key);
    }
  }, [activeDomain, availableDomains]);

  return (
    <NotificationProvider key={String(profile?.id ?? "")} staffId={String(profile?.id ?? "")}>
      <PageHeaderExtraProvider onChange={setPageHeaderExtra}>
        <WebSessionMonitor />
        <div className="h-dvh w-full overflow-hidden bg-gray-50">
          <AdminSidebarNavigation
            permissions={permissions}
            staffId={profile?.id ?? ""}
            activeDomain={activeDomain}
            availableDomains={availableDomains}
            brandHref={brandHref}
            onDomainChange={setActiveDomain}
          />
          <div className="ml-[290px] flex h-dvh min-w-0 flex-col overflow-hidden">
            <div className="flex h-full min-w-0 flex-col overflow-x-auto overflow-y-hidden">
              <div className="flex h-full min-w-[1370px] flex-col">
                <AppHeader
                  pageTitle={pathname === "/notifications" ? "전체 알림" : headerTitle}
                  headerActions={
                    <>
                      {pageHeaderExtra}
                      <NotificationDropdown />
                    </>
                  }
                  showSearch={false}
                  notifications={null}
                  userMenu={{
                    name: displayName,
                    subtitle,
                    description,
                    actionItems: [{ label: "내 프로필", href: "/admin-settings/profile" }],
                    signOutItem: { label: "로그아웃", onClick: handleSignOut },
                  }}
                />
                <main className="mx-auto min-h-0 w-full max-w-[1800px] flex-1 overflow-y-auto px-4 py-5">
                  {children}
                </main>
              </div>
            </div>
          </div>
        </div>
      </PageHeaderExtraProvider>
    </NotificationProvider>
  );
}

type AdminSidebarNavigationProps = {
  permissions: string[];
  staffId: number | string;
  activeDomain: StaffSidebarDomain;
  availableDomains: typeof STAFF_SIDEBAR_DOMAIN_OPTIONS;
  brandHref: string;
  onDomainChange: React.Dispatch<React.SetStateAction<StaffSidebarDomain>>;
};

const AdminSidebarNavigation = React.memo(function AdminSidebarNavigation({
  permissions,
  staffId,
  activeDomain,
  availableDomains,
  brandHref,
  onDomainChange,
}: AdminSidebarNavigationProps) {
  const [navigationBadges, setNavigationBadges] = React.useState<NavigationBadgeMap>(() =>
    getCachedNavigationBadges(staffId),
  );
  const requestInFlightRef = React.useRef(false);
  const refreshPendingRef = React.useRef(false);
  const sidebarMenus = React.useMemo(
    () => buildStaffSidebarMenus(permissions, navigationBadges),
    [navigationBadges, permissions],
  );
  const menu = React.useMemo(() => mergeStaffSidebarMenu(sidebarMenus, activeDomain), [activeDomain, sidebarMenus]);

  React.useEffect(() => {
    let disposed = false;

    const refreshNavigationBadges = async (force = true) => {
      if (document.visibilityState === "hidden") return;

      if (requestInFlightRef.current) {
        refreshPendingRef.current = true;
        return;
      }

      requestInFlightRef.current = true;

      try {
        const nextBadges = await fetchNavigationBadges(staffId, { force });

        if (disposed) return;
        setNavigationBadges((currentBadges) =>
          areNavigationBadgesEqual(currentBadges, nextBadges) ? currentBadges : nextBadges,
        );
      } finally {
        requestInFlightRef.current = false;

        if (!disposed && refreshPendingRef.current) {
          refreshPendingRef.current = false;
          void refreshNavigationBadges(true);
        }
      }
    };

    const handleRefresh = () => {
      void refreshNavigationBadges(true);
    };

    void refreshNavigationBadges(false);

    const intervalId = window.setInterval(handleRefresh, 30_000);
    let queueTimer: ReturnType<typeof setTimeout> | undefined;
    const stopQueue = subscribeHospitalChatbotQueue(() => {
      clearTimeout(queueTimer);
      queueTimer = setTimeout(handleRefresh, 250);
    });
    window.addEventListener("focus", handleRefresh);
    window.addEventListener(NAVIGATION_BADGE_REFRESH_EVENT, handleRefresh);

    return () => {
      disposed = true;
      stopQueue();
      clearTimeout(queueTimer);
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener(NAVIGATION_BADGE_REFRESH_EVENT, handleRefresh);
    };
  }, [staffId]);

  const sidebarTopContent =
    availableDomains.length > 1 ? (
      <div className="rounded-xl bg-white/10 p-1">
        <div className="grid grid-cols-2 gap-1">
          {availableDomains.map((domain) => {
            const isActive = domain.key === activeDomain;

            return (
              <button
                key={domain.key}
                type="button"
                onClick={() => onDomainChange(domain.key)}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? "bg-white text-[#302E3F] shadow-sm" : "text-white/65 hover:text-white"
                }`}
              >
                {domain.label}
              </button>
            );
          })}
        </div>
      </div>
    ) : null;

  return (
    <AppSidebar
      menu={menu}
      topContent={sidebarTopContent}
      sectionLabels={{
        main: activeDomain === "hospital" ? "병의원메뉴" : "뷰티메뉴",
        others: "",
      }}
      brand={{
        href: brandHref,
        expandedLogo: (
          <div className="flex items-center">
            <Image
              src="/images/logo/board_logo_dark.png"
              alt="뷰랩 관리자"
              width={160}
              height={36}
              className="block h-auto w-[160px]"
              priority
            />
          </div>
        ),
      }}
    />
  );
});

function areNavigationBadgesEqual(current: NavigationBadgeMap, next: NavigationBadgeMap) {
  const currentKeys = Object.keys(current);
  const nextKeys = Object.keys(next);

  if (currentKeys.length !== nextKeys.length) return false;

  return currentKeys.every(
    (key) => current[key]?.count === next[key]?.count && current[key]?.has_new === next[key]?.has_new,
  );
}

function resolveFirstSidebarPath(menu: ReturnType<typeof mergeStaffSidebarMenu>) {
  const items = [...menu.main, ...(menu.others ?? [])];

  for (const item of items) {
    if (item.path) {
      return item.path;
    }

    const firstSubItem = item.subItems?.[0];
    if (firstSubItem?.path) {
      return firstSubItem.path;
    }
  }

  return null;
}

function resolveHeaderPageTitle(
  pathname: string,
  activeDomain: StaffSidebarDomain,
  menu: ReturnType<typeof mergeStaffSidebarMenu>,
) {
  if (pathname === "/") {
    return activeDomain === "beauty" ? "뷰티 대시보드" : "병의원 대시보드";
  }

  const menuMatches = [...menu.main, ...(menu.others ?? [])]
    .flatMap((item) => {
      if (item.path) {
        return [{ path: item.path, title: item.name }];
      }

      return (item.subItems ?? []).map((subItem) => ({
        path: subItem.path,
        title: subItem.name,
      }));
    })
    .filter(({ path }) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((left, right) => right.path.length - left.path.length);

  if (menuMatches[0]) {
    return resolveAdminPageByPath(menuMatches[0].path)?.headerTitle ?? menuMatches[0].title;
  }

  const segments = pathname.split("/").filter(Boolean);

  for (let length = segments.length; length > 0; length -= 1) {
    const definition = resolveAdminPageByPath(`/${segments.slice(0, length).join("/")}`);

    if (definition) {
      return definition.title;
    }
  }

  return "뷰랩 관리자";
}
