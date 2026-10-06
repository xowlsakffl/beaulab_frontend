import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import ReviewExposureBoardClient from "@/components/review-exposure/ReviewExposureBoardClient";

export const metadata = buildAdminPageMetadata("/content-manage/reviews");

export default function Page() {
  return <ReviewExposureBoardClient />;
}
