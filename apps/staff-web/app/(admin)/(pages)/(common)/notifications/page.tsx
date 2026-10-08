import { Suspense } from "react";
import type { Metadata } from "next";
import { SpinnerBlock } from "@beaulab/ui-admin";
import { NotificationsPage } from "@/components/notification/NotificationsPage";

export const metadata: Metadata = { title: "전체 알림 | 뷰랩 관리자" };

export default function Page() {
  return (
    <Suspense fallback={<SpinnerBlock label="알림 불러오는 중" />}>
      <NotificationsPage />
    </Suspense>
  );
}
