"use client";
import React from "react";
import { FormCheckbox } from "@beaulab/ui-admin";
import type { PermissionItem } from "@/lib/account-staff/types";

function GroupCheck({
  names,
  selected,
  onChange,
  disabled,
  label,
}: {
  names: string[];
  selected: Set<string>;
  onChange: (names: string[], checked: boolean) => void;
  disabled: boolean;
  label: string;
}) {
  const count = names.filter((name) => selected.has(name)).length;
  return (
    <FormCheckbox
      label={label}
      ariaLabel={label}
      labelClassName="text-xs font-medium text-gray-600"
      disabled={disabled}
      checked={names.length > 0 && count === names.length}
      indeterminate={count > 0 && count < names.length}
      onChange={(checked) => onChange(names, checked)}
    />
  );
}

export function PermissionMatrix({
  catalog,
  value,
  onChange,
  disabled = false,
}: {
  catalog: PermissionItem[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}) {
  const groups = [...new Set(catalog.map((item) => item.group))];
  const [active, setActive] = React.useState(groups[0] ?? "");
  const group = groups.includes(active) ? active : groups[0];
  const items = catalog.filter((item) => item.group === group);
  const menus = [...new Set(items.map((item) => item.menu))];
  const actions = [...new Set(items.map((item) => item.action))];
  const selected = new Set(value);
  const toggle = (names: string[], checked: boolean) => {
    const next = new Set(value);
    names.forEach((name) => (checked ? next.add(name) : next.delete(name)));
    onChange([...next]);
  };
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
      <nav aria-label="권한 메뉴 그룹" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {groups.map((name) => {
          const permissions = catalog.filter((item) => item.group === name);
          return (
            <button
              key={name}
              type="button"
              aria-current={group === name ? "page" : undefined}
              onClick={() => setActive(name)}
              className={`flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-3 text-left text-sm ${group === name ? "bg-brand-50 font-semibold text-brand-600" : "text-gray-600 hover:bg-gray-50"}`}
            >
              <span>{name}</span>
              <span className="text-xs tabular-nums">
                {permissions.filter((item) => selected.has(item.name)).length}/{permissions.length}
              </span>
            </button>
          );
        })}
      </nav>
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap gap-x-5 gap-y-3 border-b border-gray-200 pb-4">
          {actions.map((action) => (
            <GroupCheck
              key={action}
              names={items.filter((item) => item.action === action).map((item) => item.name)}
              selected={selected}
              onChange={toggle}
              disabled={disabled}
              label={`${action} 전체`}
            />
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-theme-xs text-gray-600">
                <th className="min-w-32 px-2 py-3 text-left font-semibold">메뉴</th>
                {actions.map((action) => (
                  <th key={action} className="min-w-20 px-2 py-3 text-center font-semibold">
                    {action}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {menus.map((menu) => (
                <tr key={menu} className="border-b border-gray-100">
                  <th className="px-2 py-4 text-left text-theme-sm font-medium text-gray-800">{menu}</th>
                  {actions.map((action) => {
                    const cells = items.filter((item) => item.menu === menu && item.action === action);
                    return (
                      <td key={action} className="px-2 py-4 text-center">
                        {cells.length ? (
                          cells.map((item) => (
                            <FormCheckbox
                              key={item.name}
                              ariaLabel={`${menu} ${action}`}
                              checked={selected.has(item.name)}
                              disabled={disabled}
                              onChange={(checked) => toggle([item.name], checked)}
                            />
                          ))
                        ) : (
                          <span className="text-gray-300">-</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
