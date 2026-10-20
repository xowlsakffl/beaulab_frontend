"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, X } from "../../icons";
import { SpinnerBlock } from "../ui/spinner/Spinner";
import Label from "./Label";

type Item = { id: number; label: string; disabled?: boolean };
export function GroupedTagSelect({
  id,
  label,
  selectedItems,
  groups,
  maxSelection,
  onToggle,
  error,
  loading = false,
  loadError,
  required = false,
}: {
  id: string;
  label: string;
  selectedItems: Item[];
  groups: { key: string; label: string; items: Item[] }[];
  maxSelection: number;
  onToggle: (id: number, checked: boolean) => void;
  error?: string;
  loading?: boolean;
  loadError?: string | null;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div
      ref={container}
      className="space-y-2"
      data-field-target={id}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id} className="mb-0 text-xs font-semibold text-gray-500">
          {label}
          {required && <span className="ml-0.5 text-error-500">*</span>}
        </Label>
        <span className="text-xs text-gray-500">
          선택 {selectedItems.length}/{maxSelection}
        </span>
      </div>
      <div className={`min-h-20 rounded-xl border bg-white p-2 ${error ? "border-error-500" : "border-gray-200"}`}>
        {selectedItems.length ? (
          <div className="flex flex-wrap gap-2">
            {selectedItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggle(item.id, false)}
                aria-label={`${item.label} 선택 해제`}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600"
              >
                <span className="truncate">{item.label}</span>
                <X className="size-3 shrink-0" />
              </button>
            ))}
          </div>
        ) : (
          <span className="px-1 py-2 text-sm text-gray-400">선택된 {label}이 없습니다.</span>
        )}
      </div>
      <div className="relative">
        <button
          ref={trigger}
          id={id}
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-invalid={Boolean(error)}
          aria-describedby={error || loadError ? `${id}-error` : undefined}
          onClick={() => setOpen(!open)}
          className="flex h-8 w-full min-w-0 items-center justify-between rounded-md border border-gray-300 bg-white px-2.5 py-1 text-[13px] leading-5 text-gray-700"
        >
          전체
          <ChevronDown className="size-4 text-gray-500" />
        </button>
        {open && (
          <div
            id={`${id}-options`}
            className="absolute top-full right-0 left-0 z-[80] mt-2 max-h-72 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-lg"
          >
            {loading ? (
              <SpinnerBlock className="min-h-0 py-5" spinnerClassName="size-5" label={`${label} 불러오는 중`} />
            ) : !groups.some((group) => group.items.length) ? (
              <p className="px-3 py-4 text-sm text-gray-500">선택 가능한 {label}이 없습니다.</p>
            ) : (
              <div className="space-y-3">
                {groups.map((group) => (
                  <div
                    key={group.key}
                    className="space-y-1.5 border-t border-dashed border-gray-200 pt-2 first:border-t-0 first:pt-0"
                  >
                    <p className="px-3 py-1 text-[11px] font-bold text-brand-500">{group.label}</p>
                    {group.items.map((item) => {
                      const selected = selectedItems.some((value) => value.id === item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={selected}
                          disabled={!selected && (item.disabled || selectedItems.length >= maxSelection)}
                          onClick={() => onToggle(item.id, !selected)}
                          className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-transparent px-4 py-2 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-brand-200 bg-brand-50 font-semibold text-brand-700" : "text-gray-700 hover:border-gray-200 hover:bg-gray-50"}`}
                        >
                          <span>{item.label}</span>
                          {selected && <span className="shrink-0 text-xs font-semibold text-brand-500">선택됨</span>}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {(loadError || error) && (
        <p id={`${id}-error`} role="alert" className="text-xs text-error-500">
          {loadError || error}
        </p>
      )}
    </div>
  );
}
