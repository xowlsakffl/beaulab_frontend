"use client";

import { useEffect, type ReactNode } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AdminShell, AppSidebar, Hospital, House, UserRound, type SidebarNavItem } from "@beaulab/ui-admin";
import { useHospitalSession } from "@/hooks/common/useHospitalSession";
import { HospitalNotifications } from "@/components/notification/HospitalNotifications";
import { HospitalNotificationProvider } from "@/components/notification/HospitalNotificationProvider";

const routes: { path: string; name: string; capability: string; fullAccessOnly?: boolean }[] = [
  { path: "/", name: "홈", capability: "hospital.view" },
  { path: "/hospital-manage/profile", name: "병의원 프로필", capability: "hospital.profile.view" },
  { path: "/hospital-manage/doctors", name: "의료진 프로필", capability: "hospital.profile.view" },
  { path: "/account", name: "계정 정보", capability: "account.manage" },
  { path: "/notifications", name: "알림", capability: "hospital.profile.view" },
];

export function HospitalAdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, warning, error, logout } = useHospitalSession();
  const { profile } = session;
  const availableRoutes = routes.filter(
    (item) =>
      profile.access?.capabilities.includes(item.capability) &&
      (!item.fullAccessOnly || profile.access.mode === "FULL"),
  );
  const current = availableRoutes.find((item) => item.path === pathname || (item.path === "/hospital-manage/doctors" && pathname.startsWith(`${item.path}/`)));
  const fallbackPath = availableRoutes[0]?.path ?? "/login";
  const currentPath = current?.path;
  const home = availableRoutes.find((item) => item.path === "/");
  const hospitalPages = availableRoutes.filter((item) => item.path.startsWith("/hospital-manage/"));
  const canManageAccount = availableRoutes.some((item) => item.path === "/account");
  const menu: SidebarNavItem[] = [
    ...(home ? [{ path: home.path, name: home.name, icon: <House /> }] : []),
    ...(hospitalPages.length ? [{ name: "병의원 관리", icon: <Hospital />, subItems: hospitalPages }] : []),
  ];
  useEffect(() => {
    if (profile.access?.mode === "BLOCKED") router.replace("/login");
    else if (!currentPath) router.replace(fallbackPath);
  }, [currentPath, fallbackPath, profile.access?.mode, router]);

  return (
    <HospitalNotificationProvider
      key={`${profile.id}:${profile.hospital?.id}`}
      accountId={profile.id}
      enabled={Boolean(profile.access?.capabilities.includes("hospital.profile.view"))}
    >
      <AdminShell
        mainId="hospital-main"
        mainClassName="pb-24"
        sidebar={
          <AppSidebar
            menu={{ main: menu }}
            sectionLabels={{}}
            brand={{
              href: "/",
              expandedLogo: (
                <Image
                  src="/images/logo/board_logo_dark.png"
                  alt="뷰랩 병의원 관리자"
                  width={160}
                  height={36}
                  className="block h-auto w-[160px]"
                  priority
                />
              ),
            }}
          />
        }
        header={{
          pageTitle: current?.name ?? "병의원 관리자",
          showSearch: false,
          headerActions: profile.access?.capabilities.includes("hospital.profile.view") ? (
            <HospitalNotifications key={pathname} />
          ) : undefined,
          userMenu: {
            name: profile.hospital?.name ?? "병의원 관리자",
            subtitle: profile.nickname,
            description: profile.email ?? undefined,
            actionItems: canManageAccount ? [{ label: "계정 정보", href: "/account", icon: <UserRound /> }] : [],
            signOutItem: { label: "로그아웃", onClick: () => void logout() },
          },
        }}
      >
        {profile.access?.mode === "LIMITED" ? (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-warning-200 bg-warning-50 px-4 py-3 text-[13px] text-warning-700"
          >
            <span className="font-semibold">
              {profile.access.reason === "HOSPITAL_SUSPENDED" ? "운영중지 · 제한 이용" : "검수 승인 전 · 제한 이용"}
            </span>
            <span>병의원·의료진·계정 정보와 지원 상담을 이용할 수 있습니다.</span>
          </div>
        ) : null}
        {warning > 0 ? (
          <p role="status" className="mb-4 text-sm text-warning-600">
            {warning}초 후 로그인이 만료됩니다.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mb-4 text-sm text-error-500">
            {error}
          </p>
        ) : null}
        {current ? children : null}
      </AdminShell>
    </HospitalNotificationProvider>
  );
}
