"use client";

import type { ButtonHTMLAttributes } from "react";
import { GripVertical } from "@beaulab/ui-admin";

export function TableDragHandle({
  disabled,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className">) {
  return (
    <button
      type="button"
      draggable={!disabled}
      disabled={disabled}
      onClick={(event) => event.stopPropagation()}
      {...props}
      className="flex size-8 shrink-0 items-center justify-center rounded text-gray-400 outline-none focus-visible:ring-2 focus-visible:ring-brand-300 enabled:cursor-grab enabled:hover:bg-gray-100 enabled:hover:text-gray-600 enabled:active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-30"
    >
      <GripVertical aria-hidden="true" className="size-4" />
    </button>
  );
}

export function tableDropIndicatorClassName(edge?: "before" | "after" | "into") {
  if (edge === "into") return "!bg-brand-50 outline outline-1 -outline-offset-1 outline-brand-400";
  if (edge === "before" || edge === "after") {
    const line =
      "[&>td]:relative [&>td]:after:pointer-events-none [&>td]:after:absolute [&>td]:after:-inset-x-px [&>td]:after:z-10 [&>td]:after:h-0.5 [&>td]:after:bg-brand-400 [&>td]:after:content-[''] [&>td:first-child]:after:left-0 [&>td:last-child]:after:right-0";
    return `${line} ${edge === "before" ? "[&>td]:after:-top-px" : "[&>td]:after:-bottom-px"}`;
  }
  return "";
}
