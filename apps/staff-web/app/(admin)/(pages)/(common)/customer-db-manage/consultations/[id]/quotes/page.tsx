import { Suspense } from "react";
import { notFound } from "next/navigation";
import ConsultationDetail from "@/components/remote-consultation/ConsultationDetail";
export const metadata = { title: "견적서 관리 | 뷰랩 관리자" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  return (
    <Suspense>
      <ConsultationDetail key={`${id}:quotes`} id={Number(id)} view="quotes" />
    </Suspense>
  );
}
