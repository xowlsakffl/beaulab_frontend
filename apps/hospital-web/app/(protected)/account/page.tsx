import type { Metadata } from "next";
import HospitalAccountPageClient from "../../HospitalAccountPageClient";

export const metadata: Metadata = { title: "계정 정보 | 뷰랩 병의원 관리자" };

export default function AccountPage() {
  return <HospitalAccountPageClient />;
}
