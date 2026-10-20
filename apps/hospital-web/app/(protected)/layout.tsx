import type { ReactNode } from "react";
import { GlobalAlertProvider } from "@beaulab/ui-admin";
import { HospitalSessionProvider } from "@/components/common/HospitalSessionProvider";
import { HospitalChatbotSdkMount } from "@/components/hospital-chatbot/HospitalChatbotSdkMount";
import { HospitalAdminShell } from "@/components/common/HospitalAdminShell";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <GlobalAlertProvider>
      <HospitalSessionProvider>
        <HospitalAdminShell>{children}</HospitalAdminShell>
        <HospitalChatbotSdkMount />
      </HospitalSessionProvider>
    </GlobalAlertProvider>
  );
}
