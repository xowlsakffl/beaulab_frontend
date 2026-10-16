import type { Metadata } from "next";
import SecurityPageClient from "./SecurityPageClient";

export const metadata: Metadata = { title: "보안 설정 | 뷰랩 관리자" };

export default function SecurityPage() {
  return <SecurityPageClient />;
}
