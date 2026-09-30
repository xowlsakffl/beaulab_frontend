import { Suspense } from "react";
import ConsultationList from "@/components/remote-consultation/ConsultationList";
export const metadata = { title: "비대면 상담 DB | 뷰랩 관리자" };
export default function Page() {
  return (
    <Suspense>
      <ConsultationList />
    </Suspense>
  );
}
