import type { Metadata } from "next";
import HospitalOverviewPageClient from "./HospitalOverviewPageClient";

export const metadata: Metadata = { title: "홈 | 뷰랩 병의원 관리자" };

export default function HomePage() {
  return <HospitalOverviewPageClient />;
}
