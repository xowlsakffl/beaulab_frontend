import type { ReactNode } from "react";

import { cn } from "../../../lib/utils";

export type CategoryBadgeListProps = {
  values: Array<string | null | undefined>;
  primaryValues?: Array<string | null | undefined>;
  empty?: ReactNode;
  title?: string;
  className?: string;
  wrapLabels?: boolean;
};

export function normalizeCategoryBadgeValues(values: Array<string | null | undefined>) {
  return Array.from(
    new Set(
      values
        .flatMap((value) => (value ?? "").split("\n"))
        .map((value) => value.trim())
        .filter((value) => value !== "" && value !== "-"),
    ),
  );
}

export function CategoryBadgeList({
  values,
  primaryValues = [],
  empty = "-",
  title,
  className,
  wrapLabels = false,
}: CategoryBadgeListProps) {
  const normalizedValues = normalizeCategoryBadgeValues(values);
  const normalizedPrimaryValues = new Set(normalizeCategoryBadgeValues(primaryValues));

  if (normalizedValues.length === 0) {
    return empty;
  }

  return (
    <div className={cn("flex max-w-full min-w-0 flex-wrap items-center gap-1.5", className)} title={title}>
      {normalizedValues.map((value) => (
        <span
          key={value}
          className={cn(
            "inline-flex h-6 max-w-full min-w-0 items-center overflow-hidden rounded-full bg-brand-50 px-2.5 text-xs leading-none font-semibold whitespace-nowrap text-brand-600",
            wrapLabels && "h-auto min-h-6 rounded-md py-1 leading-4 whitespace-normal",
            normalizedPrimaryValues.has(value) && "border border-brand-600",
          )}
          title={value}
        >
          <span className={wrapLabels ? "min-w-0 break-words" : "truncate"}>{value}</span>
        </span>
      ))}
    </div>
  );
}
