import type { Metadata } from "next";

import HospitalChatbotConsultationsPageClient from "./HospitalChatbotConsultationsPageClient";

export const metadata: Metadata = {
  title: "병의원 상담 | 뷰랩 관리자",
};

export default function HospitalChatbotConsultationsPage() {
  return <HospitalChatbotConsultationsPageClient />;
}
