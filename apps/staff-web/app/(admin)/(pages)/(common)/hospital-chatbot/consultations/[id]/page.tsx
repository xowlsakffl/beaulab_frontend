import type { Metadata } from "next";

import HospitalChatbotConsultationDetailPageClient from "./HospitalChatbotConsultationDetailPageClient";

export const metadata: Metadata = {
  title: "상담 상세 | 뷰랩 관리자",
};

export default async function HospitalChatbotConsultationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <HospitalChatbotConsultationDetailPageClient consultationId={Number(id)} />;
}
