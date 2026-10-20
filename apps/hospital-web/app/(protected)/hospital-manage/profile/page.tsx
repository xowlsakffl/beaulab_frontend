import type { Metadata } from "next";
import HospitalProfilePageClient from "./HospitalProfilePageClient";

export const metadata: Metadata = { title: "병의원 프로필 | 뷰랩 병의원 관리자" };

export default function HospitalProfilePage() {
  return <HospitalProfilePageClient />;
}
