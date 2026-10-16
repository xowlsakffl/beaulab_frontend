"use client";

import React from "react";

import { ChevronDown, ChevronUp, ChevronsUpDown, Triangle } from "../../icons";
import { cn } from "../../lib/utils";
import { Button } from "../ui";

function DataTableSortMark({ active, direction }: { active: boolean; direction: "asc" | "desc" }) {
  if (!active) return <ChevronsUpDown className="size-4" />;

  return direction === "desc" ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />;
}

export function DataTableSortHeader({
  label,
  active,
  direction,
  onClick,
  className = "inline-flex items-center gap-1 px-0 text-xs",
  labelClassName,
  iconClassName = "text-gray-400",
  indicator = "triangles",
}: {
  label: React.ReactNode;
  active: boolean;
  direction: "asc" | "desc";
  onClick: () => void;
  className?: string;
  labelClassName?: string;
  iconClassName?: string;
  indicator?: "chevrons" | "triangles";
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onClick}
      className={cn(
        className,
        indicator === "triangles" && "w-full justify-between gap-2 text-left font-semibold",
        "h-7 py-0 hover:bg-transparent hover:text-inherit",
      )}
    >
      {labelClassName ? <span className={labelClassName}>{label}</span> : label}
      <span aria-hidden="true" className={cn("shrink-0", iconClassName)}>
        {indicator === "triangles" ? (
          <span className="flex h-4 w-2.5 flex-col items-center justify-center gap-px">
            <Triangle
              className={cn(
                "size-2.5 h-1.5 fill-current",
                active && direction === "asc" ? "text-brand-500" : "text-gray-300",
              )}
              strokeWidth={0}
              preserveAspectRatio="none"
            />
            <Triangle
              className={cn(
                "size-2.5 h-1.5 rotate-180 fill-current",
                active && direction === "desc" ? "text-brand-500" : "text-gray-300",
              )}
              strokeWidth={0}
              preserveAspectRatio="none"
            />
          </span>
        ) : (
          <DataTableSortMark active={active} direction={direction} />
        )}
      </span>
    </Button>
  );
}
