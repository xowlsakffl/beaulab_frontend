"use client";
import { NotificationListFilters } from "@beaulab/ui-admin";
import type { ReactNode } from "react";
import type { NotificationQuery, NotificationType } from "@/lib/notification/types";
export function NotificationFilters({
  draft,
  types,
  onChange,
  onReset,
  actions,
}: {
  draft: NotificationQuery;
  types: NotificationType[];
  onChange: (query: NotificationQuery) => void;
  onReset: () => void;
  actions?: ReactNode;
}) {
  return (
    <NotificationListFilters
      draft={draft}
      types={types}
      onChange={(value) => onChange({ ...draft, ...value })}
      onReset={onReset}
      actions={actions}
    />
  );
}
