import { Bell, CalendarDays, Database, Megaphone, MessagesSquare } from "@beaulab/ui-admin";
import { notificationReadLabel } from "@/lib/notification/list";
import type { StaffNotification } from "@/lib/notification/types";

export function NotificationItemIcon({ row }: { row: StaffNotification }) {
  const kind = row.type.includes("hospital_event_ad")
    ? "ad"
    : row.type.includes("hospital_event_db") || row.type.includes("real_model")
      ? "db"
      : row.type.includes("chatbot") || row.type.includes("remote_consultation")
        ? "chat"
        : row.type.includes("hospital_event")
          ? "event"
          : "other";
  const Icon = { ad: Megaphone, db: Database, chat: MessagesSquare, event: CalendarDays, other: Bell }[kind];
  const colors = {
    ad: "bg-purple-50 text-purple-600",
    db: "bg-emerald-50 text-emerald-600",
    chat: "bg-blue-50 text-blue-600",
    event: "bg-amber-50 text-amber-600",
    other: "bg-gray-100 text-gray-500",
  }[kind];
  return (
    <span className={`relative flex size-9 shrink-0 items-center justify-center rounded-lg ${colors}`}>
      <Icon className="size-[18px]" aria-hidden />
      {row.unreadActive && (
        <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-brand-500 ring-2 ring-white" />
      )}
      <span className="sr-only">{notificationReadLabel(row)}</span>
    </span>
  );
}
