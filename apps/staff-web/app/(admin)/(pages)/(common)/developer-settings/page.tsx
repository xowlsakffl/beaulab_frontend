import type { Metadata } from "next";
import { Can } from "@/components/common/guard";
import DeveloperToolsSection from "@/components/developer-settings/DeveloperToolsSection";
import VersionPoliciesSection from "@/components/developer-settings/VersionPoliciesSection";

export const metadata: Metadata = { title: "개발자 설정 | 뷰랩 관리자" };

export default function DeveloperSettingsPage() {
  return (
    <Can permission="beaulab.developer_setting.manage">
      <div className="space-y-4">
        <DeveloperToolsSection />
        <VersionPoliciesSection />
      </div>
    </Can>
  );
}
