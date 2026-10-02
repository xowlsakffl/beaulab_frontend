import { Suspense } from "react";
import { notFound } from "next/navigation";
import ConsultationDetail from "@/components/remote-consultation/ConsultationDetail";
export const metadata = { title: "병의원 답변 상세 | 뷰랩 관리자" };
export default async function Page({ params }: { params: Promise<{ id: string; quoteId: string }> }) {
  const { id, quoteId } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(quoteId)) notFound();
  return (
    <Suspense>
      <ConsultationDetail key={`${id}:${quoteId}`} id={Number(id)} view="quote" quoteId={Number(quoteId)} />
    </Suspense>
  );
}
