"use client";

type FilterTab<T extends string | number> = {
  value: T;
  label: string;
  count?: string | number;
  title?: string;
  disabled?: boolean;
};

type Props<T extends string | number> = {
  items: readonly FilterTab<T>[];
  value: T;
  onValueChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  busy?: boolean;
};

export function FilterTabs<T extends string | number>({
  items,
  value,
  onValueChange,
  ariaLabel,
  className = "",
  busy,
}: Props<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      aria-busy={busy}
      className={`flex min-w-0 flex-wrap items-center gap-x-1 ${className}`}
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={selected}
            title={item.title ?? item.label}
            disabled={item.disabled}
            onClick={() => onValueChange(item.value)}
            className={`inline-flex h-9 max-w-full min-w-0 items-center justify-center gap-1.5 px-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "font-semibold text-brand-600" : "font-medium text-gray-500 hover:text-gray-800"}`}
          >
            <span className="truncate">{item.label}</span>
            {item.count !== undefined ? <span className="shrink-0 text-[11px] tabular-nums">{item.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
