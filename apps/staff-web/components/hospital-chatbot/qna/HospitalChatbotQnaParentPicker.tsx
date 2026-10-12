import React from "react";
import { Check, ChevronDown, CornerDownRight, InputField, Search } from "@beaulab/ui-admin";
import type { HospitalChatbotQnaTreeItem } from "@/lib/hospital-chatbot/qna";

type Props = {
  items: HospitalChatbotQnaTreeItem[];
  value: number | null;
  disabled: boolean;
  onChange: (id: number | null) => void;
};

export function HospitalChatbotQnaParentPicker({ items, value, disabled, onChange }: Props) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const container = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const options = React.useRef<Array<HTMLButtonElement | null>>([]);
  const listId = React.useId();
  const selected = items.find((item) => item.id === value);
  const path = (item: HospitalChatbotQnaTreeItem) => [item.parent_path, item.question].filter(Boolean).join(" > ");
  const label = selected ? path(selected) : value === null ? "최상위에 등록" : "상위 항목 확인 필요";
  const results = items.filter((item) => path(item).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  React.useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const outside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const choose = (id: number | null) => {
    onChange(id);
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div
      ref={container}
      className="relative min-w-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (!open) return;
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        } else if (event.key === "Enter" && event.target === input.current) {
          event.preventDefault();
          if (results[0]) choose(results[0].id);
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const index = options.current.findIndex((option) => option === document.activeElement);
          const next = index + (event.key === "ArrowDown" ? 1 : -1);
          options.current[Math.max(0, Math.min(results.length, next))]?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        id="qna-parent"
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={listId}
        className="flex h-8 w-full min-w-0 items-center gap-2 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-left text-[13px] leading-5 text-gray-800 outline-none hover:border-gray-400 focus-visible:ring-2 focus-visible:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-50"
        title={label}
        onClick={() => {
          setSearch("");
          setOpen((current) => !current);
        }}
      >
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <ChevronDown className="size-4 shrink-0 text-gray-500" />
      </button>
      {open && !disabled && (
        <div
          id={listId}
          className="absolute top-full right-0 left-0 z-30 mt-1 rounded-lg border border-gray-200 bg-white p-2 shadow-lg"
        >
          <div className="relative mb-2">
            <Search aria-hidden className="pointer-events-none absolute top-2 left-3 z-10 size-4 text-gray-400" />
            <InputField
              ref={input}
              aria-label="상위 항목 검색"
              placeholder="항목 검색"
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div role="group" aria-label="상위 항목 목록" className="max-h-56 overflow-y-auto overscroll-contain">
            <button
              type="button"
              ref={(element) => {
                options.current[0] = element;
              }}
              aria-pressed={value === null}
              onClick={() => choose(null)}
              className="flex w-full items-center justify-between gap-2 rounded px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 focus-visible:bg-gray-100 focus-visible:outline-none"
            >
              최상위에 등록{value === null && <Check className="size-4 shrink-0 text-brand-500" />}
            </button>
            {results.map((item, index) => (
              <button
                key={item.id}
                type="button"
                ref={(element) => {
                  options.current[index + 1] = element;
                }}
                aria-pressed={value === item.id}
                title={path(item)}
                onClick={() => choose(item.id)}
                style={{ paddingLeft: 12 + ((item.depth ?? 1) - 1) * 20 }}
                className={`flex w-full items-center gap-2 rounded py-2 pr-3 text-left text-sm outline-none hover:bg-gray-100 focus-visible:bg-gray-100 ${value === item.id ? "bg-brand-50 text-brand-600" : "text-gray-700"}`}
              >
                {(item.depth ?? 1) > 1 && <CornerDownRight className="size-3.5 shrink-0 text-gray-400" />}
                <span className={`min-w-0 flex-1 break-words ${(item.depth ?? 1) === 1 ? "font-medium" : ""}`}>
                  {item.question}
                </span>
                {value === item.id && <Check className="size-4 shrink-0" />}
              </button>
            ))}
            {results.length === 0 && (
              <p className="px-3 py-4 text-center text-sm text-gray-400">검색 결과가 없습니다.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
