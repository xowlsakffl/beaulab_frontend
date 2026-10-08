"use client";

import { Button, CheckCheck } from "@beaulab/ui-admin";
import { useStaffNotifications } from "./NotificationProvider";

export function NotificationReadAllButton() {
  const { inbox, error, busy, loading, requestReadAll } = useStaffNotifications();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={requestReadAll}
      disabled={busy || loading || !!error || !inbox?.unreadCount || !inbox.readAllToken}
    >
      <CheckCheck className="size-4" />
      모두 읽음
    </Button>
  );
}
