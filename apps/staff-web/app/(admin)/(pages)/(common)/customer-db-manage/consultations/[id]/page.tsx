import { Suspense } from "react";
import { notFound } from "next/navigation";
import ConsultationDetail from "@/components/remote-consultation/ConsultationDetail";
export const metadata = { title: "비대면 상담 상세 | 뷰랩 관리자" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  return (
    <Suspense>
      <ConsultationDetail key={id} id={Number(id)} view="application" />
    </Suspense>
  );
}
