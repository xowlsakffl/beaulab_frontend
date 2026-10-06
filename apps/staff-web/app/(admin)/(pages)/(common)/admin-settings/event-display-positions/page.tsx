import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import EventExposureBoardClient from "@/components/event-exposure/EventExposureBoardClient";

export const metadata = buildAdminPageMetadata("/admin-settings/event-display-positions");

export default function EventDisplayPositionsPage() {
  return <EventExposureBoardClient />;
}
