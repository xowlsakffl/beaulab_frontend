"use client";

import { Button, CheckCheck } from "@beaulab/ui-admin";
import { useStaffNotifications } from "./NotificationProvider";

export function NotificationReadAllButton() {
  const { inbox, error, busy, loading, requestReadAll } = useStaffNotifications();
  return (
    <Button
      type="button"
      variant="ghost"
      size="filter"
      aria-label="모두 읽음"
      title="모두 읽음"
      onClick={requestReadAll}
      disabled={busy || loading || !!error || !inbox?.unreadCount || !inbox.readAllToken}
    >
      <CheckCheck aria-hidden="true" className="size-3.5" />
      모두 읽음
    </Button>
  );
}
