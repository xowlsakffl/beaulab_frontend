import type { Metadata } from "next";

import HospitalChatbotConsultationsPageClient from "./HospitalChatbotConsultationsPageClient";

export const metadata: Metadata = {
  title: "상담 연결 | 뷰랩 관리자",
};

export default function HospitalChatbotConsultationsPage() {
  return <HospitalChatbotConsultationsPageClient />;
}
