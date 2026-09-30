import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import AccountUserStatistics from "@/components/account-user/statistics/AccountUserStatistics";

export const metadata = buildAdminPageMetadata("/user-manage/statistics");

export default function Page() {
  return <AccountUserStatistics />;
}
