import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import { ConsultationPricingPage } from "@/components/consultation-pricing/ConsultationPricingPage";

export const metadata = buildAdminPageMetadata("/admin-settings/db-pricing");

export default function DbPricingSettingsPage() {
  return <ConsultationPricingPage />;
}
