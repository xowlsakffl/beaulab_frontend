import type { Metadata } from "next";
import { DoctorGallery } from "@/components/doctor/DoctorGallery";

export const metadata: Metadata = { title: "의료진 프로필 | 뷰랩 병의원 관리자" };

export default function DoctorProfilesPage() {
  return <DoctorGallery />;
}
