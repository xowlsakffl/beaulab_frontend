import type { ReactNode } from "react";
import { ImageOff } from "@beaulab/ui-admin";

export function EmptyImagePlaceholder({
  className = "",
  label = "이미지 없음",
  compact = false,
}: {
  className?: string;
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`flex min-w-0 flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50 ${compact ? "gap-1" : "gap-2"} ${className}`}
    >
      <ImageOff className={`${compact ? "size-4" : "size-6"} shrink-0 text-gray-300`} aria-hidden="true" />
      <span className={`whitespace-nowrap text-gray-400 ${compact ? "text-[10px] leading-4" : "text-xs"}`}>
        이미지 없음
      </span>
    </div>
  );
}

export function ImageSlotLabel({ children }: { children: ReactNode }) {
  return (
    <span className="pointer-events-none absolute top-2 left-2 z-10 rounded bg-gray-800 px-2 py-0.5 text-[10px] leading-4 font-semibold text-white">
      {children}
    </span>
  );
}
