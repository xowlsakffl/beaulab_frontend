"use client";

import { useEffect, type ComponentProps, type ReactNode } from "react";
import { AppHeader } from "./AppHeader";

type AdminShellProps = {
  sidebar: ReactNode;
  header: ComponentProps<typeof AppHeader>;
  children: ReactNode;
  contentClassName?: string;
  mainClassName?: string;
  mainId?: string;
};

export function AdminShell({
  sidebar,
  header,
  children,
  contentClassName = "min-w-[1370px]",
  mainClassName = "",
  mainId,
}: AdminShellProps) {
  useEffect(() => {
    document.documentElement.classList.add("admin-shell-scroll-lock");
    document.body.classList.add("admin-shell-scroll-lock");
    return () => {
      document.documentElement.classList.remove("admin-shell-scroll-lock");
      document.body.classList.remove("admin-shell-scroll-lock");
    };
  }, []);

  return (
    <div className="h-dvh w-full overflow-hidden bg-gray-50">
      {sidebar}
      <div className="ml-[290px] flex h-dvh min-w-0 flex-col overflow-hidden">
        <div className="flex h-full min-w-0 flex-col overflow-x-auto overflow-y-hidden">
          <div className={`flex h-full flex-col ${contentClassName}`}>
            <AppHeader {...header} />
            <main
              id={mainId}
              className={`mx-auto min-h-0 w-full max-w-[1800px] flex-1 overflow-y-auto px-4 py-5 ${mainClassName}`}
            >
              {children}
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
