"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowLeft, LockKeyhole } from "@beaulab/ui-admin";
import { getSession, subscribeStaffSession } from "@/lib/common/auth/session";
import { buildStaffSidebarMenus } from "@/components/common/sidebar-menu";

export default function AccessDeniedPage() {
  const session = useSyncExternalStore(subscribeStaffSession, getSession, () => null);
  const menus = buildStaffSidebarMenus(session?.auth?.permissions ?? []).domainMenus;
  const items = [...menus.hospital.main, ...menus.hospital.others, ...menus.beauty.main, ...menus.beauty.others];
  const destination = items.flatMap((item) =>
    item.path ? [item.path] : (item.subItems?.map((child) => child.path) ?? []),
  )[0];

  return (
    <section
      className="flex min-h-[calc(100dvh-180px)] flex-col items-center justify-center gap-4 text-center"
      aria-labelledby="access-denied-title"
    >
      <LockKeyhole className="size-8 text-gray-400" aria-hidden="true" />
      <div className="space-y-2">
        <h1 id="access-denied-title" className="text-base font-semibold text-gray-900">
          접근 권한이 없습니다.
        </h1>
        <p className="text-sm text-gray-500">이 화면을 이용하려면 관리자에게 권한을 요청해 주세요.</p>
      </div>
      <Link
        href={destination ?? "/admin-settings/profile"}
        replace
        className="inline-flex h-8 items-center gap-1.5 rounded border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        {destination ? "사용 가능한 메뉴로 이동" : "내 프로필로 이동"}
      </Link>
    </section>
  );
}
