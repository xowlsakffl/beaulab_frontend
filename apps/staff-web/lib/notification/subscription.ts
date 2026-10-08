import { realtime } from "@/lib/common/realtime";

export function subscribeNotificationInbox(staffId: string, invalidate: () => void, onReady: (ready: boolean) => void) {
  const echo = realtime();
  if (!echo || !staffId) {
    onReady(false);
    return () => undefined;
  }

  const name = `staff.${staffId}`;
  const channel = echo.private(name);
  const connection = echo.connector.pusher.connection;
  let disposed = false;
  const changed = ({ current }: { current: string }) => {
    if (!disposed && current !== "connected") onReady(false);
  };
  channel.listen(".staff.notifications.invalidate", invalidate);
  channel.subscribed(() => {
    if (disposed) return;
    onReady(true);
    invalidate();
  });
  channel.error(() => {
    if (!disposed) onReady(false);
  });
  connection.bind("state_change", changed);

  return () => {
    disposed = true;
    connection.unbind("state_change", changed);
    channel.stopListening(".staff.notifications.invalidate", invalidate);
    echo.leave(name);
  };
}
