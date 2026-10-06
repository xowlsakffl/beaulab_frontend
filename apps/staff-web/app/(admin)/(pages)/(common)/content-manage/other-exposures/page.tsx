import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import BannerBoardClient from "@/components/banner-exposure/BannerBoardClient";

export const metadata = buildAdminPageMetadata("/content-manage/other-exposures");

export default function OtherExposurePage() {
  return <BannerBoardClient area="other" />;
}
