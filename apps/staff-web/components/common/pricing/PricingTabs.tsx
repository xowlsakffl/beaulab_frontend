"use client";

import { SegmentedTabs } from "@beaulab/ui-admin";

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
    <div className="min-w-0 overflow-x-auto">
      <SegmentedTabs
        variant="brand"
        size="lg"
        className="w-max"
        items={items.map((item) => ({ ...item, value: String(item.value), disabled }))}
        value={String(value)}
        onValueChange={(next) => {
          const item = items.find((item) => String(item.value) === next);
          if (item) onChange(item.value);
        }}
      />
    </div>
  );
}
