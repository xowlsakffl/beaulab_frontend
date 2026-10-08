import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import { AdPricingPage } from "@/components/hospital-event-ad/pricing/AdPricingPage";

export const metadata = buildAdminPageMetadata("/admin-settings/ad-pricing");

export default function AdPricingSettingsPage() {
  return <AdPricingPage />;
}
