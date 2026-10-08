"use client";

import { Button } from "@beaulab/ui-admin";

export function PricingTabs<T extends string | number>({
  items,
  value,
  onChange,
  disabled,
}: {
  items: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <Button
          key={item.value}
          size="sm"
          variant={value === item.value ? "brand" : "outline"}
          aria-pressed={value === item.value}
          className="h-10 min-w-[100px] px-5"
          disabled={disabled}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </Button>
      ))}
    </div>
  );
}
