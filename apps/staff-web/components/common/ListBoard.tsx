"use client";

import type { ComponentProps, HTMLAttributes } from "react";

import { Button, InputField, RotateCcw, Search } from "@beaulab/ui-admin";

export function ListBoard({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`staff-list-board min-w-0 rounded-lg border border-gray-200 bg-white ${className}`} {...props} />
  );
}

export function ListFilterPanel({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="list-filter"
      className={`min-w-0 border-b border-gray-200 bg-white px-5 ${className}`}
      {...props}
      onKeyDownCapture={(event) => {
        props.onKeyDownCapture?.(event);
        if (
          event.key === "Enter" &&
          event.target instanceof HTMLInputElement &&
          event.target.closest(".staff-list-filter-fields")
        ) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    />
  );
}

export function ListSearchInput(props: ComponentProps<typeof InputField>) {
  return (
    <div className="relative min-w-0 flex-1 [&_input]:pl-8">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-gray-400"
      />
      <InputField aria-label="검색" {...props} />
    </div>
  );
}

type ListActionProps = Omit<ComponentProps<typeof Button>, "children">;

export function ListSearchButton({ className = "", ...props }: ListActionProps) {
  return (
    <Button
      type="button"
      variant="brand"
      aria-label="검색"
      title="검색"
      {...props}
      size="icon"
      className={`size-8 shrink-0 rounded-md p-0 ${className}`}
    >
      <Search aria-hidden="true" className="size-3.5" />
    </Button>
  );
}

export function ListResetButton({ className = "", ...props }: ListActionProps) {
  return (
    <Button
      type="button"
      aria-label="검색 초기화"
      title="검색 초기화"
      {...props}
      variant="outline"
      size="icon"
      className={`size-8 shrink-0 rounded-md border-gray-200 p-0 text-gray-500 shadow-none ${className}`}
    >
      <RotateCcw aria-hidden="true" className="size-3.5" />
    </Button>
  );
}
