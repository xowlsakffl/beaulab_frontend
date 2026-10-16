import type { ReactNode } from "react";

export function FormNoticeList({ items, className = "" }: { items: readonly ReactNode[]; className?: string }) {
  return (
    <ul
      className={`list-disc space-y-1 rounded-md bg-gray-50 py-3 pr-3 pl-7 text-xs leading-5 break-words text-gray-600 ${className}`}
    >
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
