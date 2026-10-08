import type { Metadata } from "next";

import HospitalChatbotDashboardPageClient from "./HospitalChatbotDashboardPageClient";

export const metadata: Metadata = {
  title: "챗봇 대시보드 | 뷰랩 관리자",
};

export default function HospitalChatbotDashboardPage() {
  return <HospitalChatbotDashboardPageClient />;
}
