import { buildAdminPageMetadata, renderAdminPage } from "@/lib/common/routing/admin-pages";

export const metadata = buildAdminPageMetadata("/user-manage/statistics");

export default function Page() {
  return renderAdminPage("/user-manage/statistics");
}
