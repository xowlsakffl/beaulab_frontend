import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import { StaffList } from "@/components/account-staff/StaffList";

export const metadata = buildAdminPageMetadata("/admin-settings/staff");

export default function SettingsStaffPage() {
  return <StaffList />;
}
