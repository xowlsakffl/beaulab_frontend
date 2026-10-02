import type { Metadata } from "next";

import HospitalChatbotQnasPageClient from "./HospitalChatbotQnasPageClient";

export const metadata: Metadata = {
  title: "병의원 챗봇 Q&A | 뷰랩 관리자",
};

export default function HospitalChatbotQnasPage() {
  return <HospitalChatbotQnasPageClient />;
}
