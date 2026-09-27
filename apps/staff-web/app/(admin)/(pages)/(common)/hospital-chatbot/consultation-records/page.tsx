import type { Metadata } from "next";

import HospitalChatbotConsultationRecordsPageClient from "./HospitalChatbotConsultationRecordsPageClient";

export const metadata: Metadata = {
  title: "상담 기록 | 뷰랩 관리자",
};

export default function HospitalChatbotConsultationRecordsPage() {
  return <HospitalChatbotConsultationRecordsPageClient />;
}
