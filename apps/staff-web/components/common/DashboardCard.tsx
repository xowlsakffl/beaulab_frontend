import type { ReactNode } from "react";
import { Card } from "@beaulab/ui-admin";

export function DashboardCard({
  title,
  titleId,
  description,
  action,
  children,
  loading = false,
}: {
  title: string;
  titleId?: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  loading?: boolean;
}) {
  return (
    <Card as="section" className="min-w-0 rounded-xl p-5" aria-label={title} aria-busy={loading}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-base font-semibold text-gray-900">
            {title}
          </h2>
          {description ? <p className="mt-2 text-xs text-gray-500">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
