import type { Metadata } from "next";
import StaffInvitationClient from "./StaffInvitationClient";

export const metadata: Metadata = {
  title: "직원 초대 및 인증 앱 등록",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function StaffInvitationPage() {
  return <StaffInvitationClient />;
}
