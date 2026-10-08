import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import { HarmfulWordsPage } from "@/components/harmful-word/HarmfulWordsPage";

export const metadata = buildAdminPageMetadata("/admin-settings/harmful-words");

export default function Page() {
  return <HarmfulWordsPage />;
}
