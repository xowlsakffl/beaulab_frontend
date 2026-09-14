import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import VideoConsentsTableClient from "./VideoConsentsTableClient";

export const metadata = buildAdminPageMetadata("/video-manage/consents");

export default function VideoConsentsPage() {
  return <VideoConsentsTableClient />;
}
