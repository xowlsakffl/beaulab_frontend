import type { HTMLAttributes } from "react";

export function ListBoard({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`staff-list-board min-w-0 rounded-lg border border-gray-200 bg-white ${className}`} {...props} />
  );
}
