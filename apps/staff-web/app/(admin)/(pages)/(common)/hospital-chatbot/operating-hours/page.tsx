import type { Metadata } from "next";

import HospitalChatbotOperatingHoursPageClient from "./HospitalChatbotOperatingHoursPageClient";

export const metadata: Metadata = {
  title: "상담 운영 관리 | 뷰랩 관리자",
};

export default function HospitalChatbotOperatingHoursPage() {
  return <HospitalChatbotOperatingHoursPageClient />;
}
