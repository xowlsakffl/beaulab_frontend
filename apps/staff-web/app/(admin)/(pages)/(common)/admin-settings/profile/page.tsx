import type { Metadata } from "next";
import React from "react";
import ProfilePageClient from "./ProfilePageClient";

export const metadata: Metadata = {
  title: "내 프로필 | 뷰랩 관리자",
};

export default function ProfilePage() {
  return <ProfilePageClient />;
}
