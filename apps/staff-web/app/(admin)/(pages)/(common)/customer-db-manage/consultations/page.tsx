import { buildAdminPageMetadata, renderAdminPage } from "@/lib/common/routing/admin-pages";

export const metadata = buildAdminPageMetadata("/customer-db-manage/consultations");

export default function Page() {
  return renderAdminPage("/customer-db-manage/consultations");
}
