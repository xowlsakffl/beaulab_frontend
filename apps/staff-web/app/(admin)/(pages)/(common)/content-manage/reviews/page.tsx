import { buildAdminPageMetadata, renderAdminPage } from "@/lib/common/routing/admin-pages";

export const metadata = buildAdminPageMetadata("/content-manage/reviews");

export default function Page() {
  return renderAdminPage("/content-manage/reviews");
}
