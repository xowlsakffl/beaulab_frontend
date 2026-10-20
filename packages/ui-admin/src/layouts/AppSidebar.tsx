"use client";

import type { ReactNode } from "react";
import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ChevronDown } from "../icons";

export type SidebarNavSubItem = {
  name: string;
  path: string;
  pro?: boolean;
  new?: boolean;
  badgeCount?: number;
};

export type SidebarNavItem = {
  name: string;
  icon?: ReactNode;
  path?: string;
  new?: boolean;
  badgeCount?: number;
  subItems?: SidebarNavSubItem[];
};

export type SidebarBrand = {
  href?: string;
  expandedLogo: ReactNode;
  actions?: ReactNode;
};

type AppSidebarProps = {
  menu: {
    main: SidebarNavItem[];
    others?: SidebarNavItem[];
  };
  brand?: SidebarBrand;
  topContent?: ReactNode;
  sectionLabels?: {
    main?: string;
    others?: string;
  };
};

function NewBadge() {
  return (
    <span
      aria-label="신규"
      className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] leading-none font-semibold text-white"
    >
      N
    </span>
  );
}

function UnreadBadge({ count }: { count?: number }) {
  if (!count || count < 1) return null;
  return (
    <span
      aria-label={`미확인 알림 ${count}개`}
      className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] leading-none font-semibold text-white tabular-nums"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function AppSidebar({
  menu,
  brand,
  topContent,
  sectionLabels = { main: "Menu", others: "Other" },
}: AppSidebarProps) {
  const pathname = usePathname();
  const mainItems = menu.main;
  const otherItems = menu.others ?? [];

  type Submenu = { type: "main" | "others"; index: number } | null;
  const [selection, setSelection] = useState<{ pathname: string; value?: Submenu }>({ pathname });
  if (selection.pathname !== pathname) setSelection({ pathname });

  const isActive = useCallback(
    (path: string) => {
      if (path === "/") return pathname === "/";
      return pathname === path || pathname?.startsWith(`${path}/`) === true;
    },
    [pathname],
  );

  let activeSubmenu: Submenu = null;
  for (const type of ["main", "others"] as const) {
    const items = type === "main" ? mainItems : otherItems;
    const index = items.findIndex((nav) => nav.subItems?.some((item) => isActive(item.path)));
    if (index !== -1) activeSubmenu = { type, index };
  }
  const openSubmenu =
    selection.pathname === pathname && selection.value !== undefined ? selection.value : activeSubmenu;
  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    const value = openSubmenu?.type === menuType && openSubmenu.index === index ? null : { type: menuType, index };
    setSelection({ pathname, value });
  };

  const renderMenuItems = (items: SidebarNavItem[], menuType: "main" | "others") => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {(() => {
            const hasActiveSubItem = nav.subItems?.some((subItem) => isActive(subItem.path)) ?? false;
            const isOpen = openSubmenu?.type === menuType && openSubmenu?.index === index;
            const isParentActive = isOpen || hasActiveSubItem;

            return (
              <>
                {nav.subItems ? (
                  <button
                    onClick={() => handleSubmenuToggle(index, menuType)}
                    className={`group menu-item ${
                      isParentActive ? "menu-item-active" : "menu-item-inactive"
                    } cursor-pointer`}
                    aria-label={nav.name}
                    aria-expanded={isOpen}
                  >
                    <span
                      className={`inline-flex size-5 shrink-0 items-center justify-center [&>svg]:size-5 ${isParentActive ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}
                    >
                      {nav.icon ?? <span className="h-5 w-5" />}
                    </span>

                    <span className="menu-item-text">{nav.name}</span>
                    {nav.badgeCount !== undefined ? (
                      <UnreadBadge count={nav.badgeCount} />
                    ) : nav.new ? (
                      <NewBadge />
                    ) : null}

                    <ChevronDown
                      className={`ml-auto h-5 w-5 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-white" : "text-white/70"
                      }`}
                    />
                  </button>
                ) : nav.path ? (
                  <Link
                    href={nav.path}
                    className={`group menu-item ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"}`}
                  >
                    <span
                      className={`inline-flex size-5 shrink-0 items-center justify-center [&>svg]:size-5 ${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}
                    >
                      {nav.icon ?? <span className="h-5 w-5" />}
                    </span>
                    <span className="menu-item-text">{nav.name}</span>
                    {nav.badgeCount !== undefined ? (
                      <UnreadBadge count={nav.badgeCount} />
                    ) : nav.new ? (
                      <NewBadge />
                    ) : null}
                  </Link>
                ) : null}

                {nav.subItems ? (
                  <div
                    className={`grid overflow-hidden transition-all duration-300 ease-in-out ${
                      isOpen ? "mt-2 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <ul className="ml-9 min-h-0 space-y-1">
                      {nav.subItems.map((subItem) => (
                        <li key={subItem.name}>
                          <Link
                            href={subItem.path}
                            className={`menu-dropdown-item ${
                              isActive(subItem.path) ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"
                            }`}
                          >
                            <span>{subItem.name}</span>
                            {subItem.badgeCount !== undefined ? (
                              <UnreadBadge count={subItem.badgeCount} />
                            ) : subItem.new ? (
                              <NewBadge />
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            );
          })()}
        </li>
      ))}
    </ul>
  );

  return (
    <aside className="fixed top-0 left-0 z-50 flex h-dvh w-[290px] flex-col border-r border-[#302E3F] bg-[#302E3F] px-5 text-white">
      <div
        className={`flex shrink-0 items-center justify-between gap-3 ${brand?.actions ? "py-5" : topContent ? "pt-8 pb-4" : "py-8"}`}
      >
        {brand ? (
          <Link href={brand.href ?? "/"} className="min-w-0">
            {brand.expandedLogo}
          </Link>
        ) : null}
        {brand?.actions ? <div className="shrink-0">{brand.actions}</div> : null}
      </div>

      {topContent ? <div className="pb-3">{topContent}</div> : null}

      <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto duration-300 ease-linear">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            {mainItems.length > 0 ? (
              <div>
                {sectionLabels.main ? (
                  <h2 className="mb-4 flex justify-start text-xs leading-[20px] text-white/55 uppercase">
                    {sectionLabels.main}
                  </h2>
                ) : null}
                {renderMenuItems(mainItems, "main")}
              </div>
            ) : null}

            {mainItems.length > 0 && otherItems.length > 0 ? (
              <hr className="my-2 border-0 border-t border-solid border-white/25" />
            ) : null}

            {otherItems.length > 0 ? (
              <div>
                {sectionLabels.others ? (
                  <h2 className="mb-4 flex justify-start text-xs leading-[20px] text-white/55 uppercase">
                    {sectionLabels.others}
                  </h2>
                ) : null}
                {renderMenuItems(otherItems, "others")}
              </div>
            ) : null}
          </div>
        </nav>
      </div>
    </aside>
  );
}
