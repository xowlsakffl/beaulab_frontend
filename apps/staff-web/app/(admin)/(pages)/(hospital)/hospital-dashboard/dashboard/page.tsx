import type { Metadata } from "next";
import { DashboardPageClient } from "@/components/dashboard/DashboardPageClient";

export const metadata: Metadata = {
  title: "대시보드 | 뷰랩 관리자",
};

export default function AdminDashboardPage() {
  return <DashboardPageClient />;
}
