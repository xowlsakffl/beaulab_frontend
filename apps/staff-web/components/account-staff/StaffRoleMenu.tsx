"use client";

import React from "react";
import { Button, Check, ChevronDown, Dropdown } from "@beaulab/ui-admin";
import { STAFF_ROLES } from "@/lib/account-staff/types";

export function StaffRoleMenu({
  value,
  disabled,
  onSelect,
}: {
  value: string;
  disabled: boolean;
  onSelect: (role: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const menu = React.useRef<HTMLDivElement>(null);
  const menuId = React.useId();
  React.useEffect(() => {
    if (open) {
      const buttons = menu.current?.querySelectorAll<HTMLButtonElement>("button");
      buttons?.[
        Math.max(
          0,
          STAFF_ROLES.findIndex((role) => role.value === value),
        )
      ]?.focus();
    }
  }, [open, value]);
  return (
    <div className="relative">
      <Button
        ref={trigger}
        type="button"
        size="sm"
        variant="outline"
        className="dropdown-toggle"
        disabled={disabled}
        aria-haspopup="menu"
        aria-label={`역할 선택: ${STAFF_ROLES.find((role) => role.value === value)?.label ?? "미선택"}`}
        aria-expanded={open && !disabled}
        aria-controls={open && !disabled ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {STAFF_ROLES.find((role) => role.value === value)?.label ?? "역할 선택"}
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </Button>
      <Dropdown isOpen={open && !disabled} onClose={() => setOpen(false)} className="w-44 rounded-lg! p-1">
        <div
          id={menuId}
          ref={menu}
          role="menu"
          aria-label="역할 선택"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
          }}
          onKeyDown={(event) => {
            const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
            const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
              trigger.current?.focus();
            } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
              event.preventDefault();
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? buttons.length - 1
                    : (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
              buttons[next]?.focus();
            }
          }}
        >
          {STAFF_ROLES.map((role) => (
            <button
              key={role.value}
              type="button"
              role="menuitemradio"
              aria-checked={role.value === value}
              className="flex h-8 w-full items-center justify-between gap-3 rounded px-3 text-left text-xs text-gray-700 hover:bg-brand-50 focus:bg-brand-50 focus:text-brand-600 focus:outline-none"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
                if (role.value !== value) onSelect(role.value);
              }}
            >
              {role.label}
              {role.value === value && <Check aria-hidden="true" className="size-3.5 text-brand-500" />}
            </button>
          ))}
        </div>
      </Dropdown>
    </div>
  );
}
