"use client";

import Image from "next/image";
import React from "react";
import { Dropdown, DropdownItem } from "../ui";
import { ChevronRight, LogOut } from "../../icons";

export type UserDropdownItem = {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: React.ReactNode;
};

export type UserDropdownProps = {
  name: string;
  subtitle?: string;
  description?: string;
  avatarSrc?: string;
  avatarAlt?: string;
  actionItems?: UserDropdownItem[];
  signOutItem?: UserDropdownItem;
};

function InitialAvatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-600">
      {initials || "U"}
    </span>
  );
}

export function UserDropdown({
  name,
  subtitle,
  description,
  avatarSrc,
  avatarAlt,
  actionItems = [],
  signOutItem,
}: UserDropdownProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const panelId = React.useId();

  React.useEffect(() => {
    if (!isOpen) return;
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [isOpen]);

  function toggleDropdown(event: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
    event.stopPropagation();
    setIsOpen((previous) => !previous);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleDropdown}
        className="dropdown-toggle flex size-11 shrink-0 items-center justify-center rounded-full text-gray-700 focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:outline-none"
        aria-label="사용자 메뉴"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={isOpen ? panelId : undefined}
        title="사용자 메뉴"
      >
        <span className="size-11 overflow-hidden rounded-full">
          {avatarSrc ? (
            <Image width={44} height={44} src={avatarSrc} alt={avatarAlt ?? name} />
          ) : (
            <InitialAvatar name={name} />
          )}
        </span>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="!right-0 !mt-2 w-[280px] max-w-[calc(100vw-24px)] !rounded-lg border border-gray-200 bg-white shadow-theme-lg"
      >
        <div
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-label="사용자 메뉴"
          onBlur={(event) => {
            if (
              event.relatedTarget &&
              !event.currentTarget.contains(event.relatedTarget) &&
              event.relatedTarget !== triggerRef.current
            )
              closeDropdown();
          }}
        >
          <div className="border-b border-gray-200 px-4 py-4">
            <p className="text-sm font-semibold break-words text-gray-900">{name}</p>
            {subtitle ? <p className="mt-1 text-xs break-words text-gray-500">{subtitle}</p> : null}
            {description ? <p className="mt-1 text-xs break-words text-gray-500">{description}</p> : null}
          </div>

          {actionItems.length > 0 ? (
            <ul className="space-y-1 p-2">
              {actionItems.map((item, index) => (
                <li key={`${item.label}-${index}`}>
                  <DropdownItem
                    onItemClick={closeDropdown}
                    onClick={item.onClick}
                    tag={item.href ? "a" : "button"}
                    href={item.href}
                    baseClassName="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-[13px] font-medium text-gray-700 hover:bg-brand-50 hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500"
                  >
                    {item.icon ? (
                      <span aria-hidden className="shrink-0 [&_svg]:size-4">
                        {item.icon}
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1 break-words">{item.label}</span>
                    <ChevronRight className="size-3.5 shrink-0 text-gray-400" aria-hidden />
                  </DropdownItem>
                </li>
              ))}
            </ul>
          ) : null}

          {signOutItem ? (
            <div className="border-t border-gray-200 p-2">
              <DropdownItem
                onItemClick={closeDropdown}
                onClick={signOutItem.onClick}
                tag={signOutItem.href ? "a" : "button"}
                href={signOutItem.href}
                baseClassName="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-[13px] font-medium text-gray-600 hover:bg-error-50 hover:text-error-600 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <LogOut className="size-4 shrink-0" aria-hidden />
                {signOutItem.label}
              </DropdownItem>
            </div>
          ) : null}
        </div>
      </Dropdown>
    </div>
  );
}
