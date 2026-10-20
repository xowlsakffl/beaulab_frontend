import type { Metadata } from "next";
import HospitalNotificationsPageClient from "./HospitalNotificationsPageClient";

export const metadata: Metadata = { title: "알림 | 뷰랩 병의원 관리자" };
export default function Page() {
  return <HospitalNotificationsPageClient />;
}
