import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import { NicknameSettingsPage } from "@/components/nickname/NicknameSettingsPage";

export const metadata = buildAdminPageMetadata("/admin-settings/nicknames");

export default function SettingsNicknamesPage() {
  return <NicknameSettingsPage />;
}
