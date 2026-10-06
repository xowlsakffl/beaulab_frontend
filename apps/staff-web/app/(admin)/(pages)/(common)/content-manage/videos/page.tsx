import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import VideoExposureBoardClient from "@/components/video-exposure/VideoExposureBoardClient";

export const metadata = buildAdminPageMetadata("/content-manage/videos");

export default function ContentVideosPage() {
  return <VideoExposureBoardClient />;
}
