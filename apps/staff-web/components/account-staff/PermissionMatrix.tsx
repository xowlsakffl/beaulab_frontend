"use client";
import React from "react";
import { DataTable, FormCheckbox, type DataTableColumn } from "@beaulab/ui-admin";
import type { PermissionItem } from "@/lib/account-staff/types";
import { buildStaffPermissionCatalog } from "./permission-catalog";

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
      size="sm"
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
  catalog: sourceCatalog,
  value,
  onChange,
  disabled = false,
}: {
  catalog: PermissionItem[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}) {
  const catalog = React.useMemo(() => buildStaffPermissionCatalog(sourceCatalog), [sourceCatalog]);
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
  const columns: DataTableColumn<string>[] = [
    {
      key: "menu",
      header: "메뉴",
      headerClassName: "min-w-32 px-3 py-3 text-left text-xs font-semibold text-gray-600",
      cellClassName: "px-3 py-4 text-left align-middle text-xs font-medium text-gray-800",
      render: (menu) => menu,
    },
    ...actions.map((action) => ({
      key: action,
      header: action,
      headerClassName: "min-w-20 px-3 py-3 text-center text-xs font-semibold text-gray-600",
      cellClassName: "px-3 py-4 text-center align-middle",
      render: (menu: string) => {
        const cells = items.filter((item) => item.menu === menu && item.action === action);
        return cells.length ? (
          <div className="flex items-center justify-center gap-2">
            {cells.map((item) => (
              <FormCheckbox
                size="sm"
                key={item.name}
                ariaLabel={`${menu} ${action}`}
                checked={selected.has(item.name)}
                disabled={disabled}
                onChange={(checked) => toggle([item.name], checked)}
              />
            ))}
          </div>
        ) : (
          <span className="text-xs text-gray-300">-</span>
        );
      },
    })),
  ];
  return (
    <div className="grid min-w-0 grid-cols-[180px_minmax(0,1fr)] overflow-hidden rounded-b-xl border-t border-gray-200">
      <nav aria-label="권한 메뉴 그룹" className="min-w-0 border-r border-gray-200 bg-gray-50/60">
        <div className="flex min-h-10 items-center border-b border-gray-200 px-4 text-xs font-semibold text-gray-500">
          업무
        </div>
        {groups.map((name) => {
          const permissions = catalog.filter((item) => item.group === name);
          return (
            <button
              key={name}
              type="button"
              aria-current={group === name ? "page" : undefined}
              onClick={() => setActive(name)}
              className={`flex min-h-10 w-full items-center justify-between gap-3 border-b border-gray-200/70 px-4 py-3 text-left text-xs focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-inset ${group === name ? "bg-brand-50 font-semibold text-brand-600" : "text-gray-600 hover:bg-gray-100"}`}
            >
              <span className="min-w-0 break-words">{name}</span>
              <span className="shrink-0 text-[11px] tabular-nums">
                {permissions.filter((item) => selected.has(item.name)).length}/{permissions.length}
              </span>
            </button>
          );
        })}
      </nav>
      <div className="min-w-0">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-2">
          <h3 className="text-xs font-semibold text-gray-800">{group ?? "권한"}</h3>
          <span className="text-[11px] text-gray-500 tabular-nums">
            {items.filter((item) => selected.has(item.name)).length} / {items.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-3 border-b border-gray-200 px-4 py-3">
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
        <DataTable
          variant="embedded"
          columns={columns}
          rows={menus}
          getRowKey={(menu) => menu}
          getRowClassName={() => "last:border-b last:border-gray-200"}
          tableClassName="w-full"
          emptyText="설정할 권한이 없습니다."
          emptyTextClassName="text-xs"
        />
      </div>
    </div>
  );
}
