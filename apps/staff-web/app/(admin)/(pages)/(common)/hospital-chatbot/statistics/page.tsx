import type { Metadata } from "next";

import HospitalChatbotStatisticsPageClient from "./HospitalChatbotStatisticsPageClient";

export const metadata: Metadata = {
  title: "챗봇 통계 | 뷰랩 관리자",
};

export default function HospitalChatbotStatisticsPage() {
  return <HospitalChatbotStatisticsPageClient />;
}
