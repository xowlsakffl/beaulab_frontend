import { redirect } from "next/navigation";

import { manageConsultationPath } from "@/lib/hospital-chatbot/consultation-manage";

/**
 * 옛 상세 주소. 상담 관리 화면이 목록과 대화를 한 화면에 합치면서 상세 페이지는 없어졌다.
 * 저장해 둔 링크와 알림에서 오는 주소가 깨지지 않게 같은 상담을 연 화면으로 보낸다.
 */
export default async function HospitalChatbotConsultationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const consultationId = Number(id);

  redirect(Number.isInteger(consultationId) && consultationId > 0 ? manageConsultationPath(consultationId) : "/hospital-chatbot/consultations");
}
