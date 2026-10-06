import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import BannerBoardClient from "@/components/banner-exposure/BannerBoardClient";

export const metadata = buildAdminPageMetadata("/content-manage/banners");

export default function ContentBannersPage() {
  return <BannerBoardClient />;
}
