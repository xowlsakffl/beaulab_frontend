import type { ReactNode } from "react";
import { HospitalSessionProvider } from "@/components/common/HospitalSessionProvider";
import { HospitalChatbotSdkMount } from "@/components/hospital-chatbot/HospitalChatbotSdkMount";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <HospitalSessionProvider>
      {children}
      <HospitalChatbotSdkMount />
    </HospitalSessionProvider>
  );
}
