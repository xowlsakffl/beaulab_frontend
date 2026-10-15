import type { ReactNode } from "react";
import { ListBoard } from "@/components/common/ListBoard";

export function HospitalChatbotStatisticsSection({
  title,
  action,
  children,
  loading = false,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  loading?: boolean;
  className?: string;
}) {
  return (
    <ListBoard role="region" aria-label={title} aria-busy={loading} className={`flex min-w-0 flex-col ${className}`}>
      <div className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-800">{title}</h2>
        {action}
      </div>
      {children}
    </ListBoard>
  );
}
