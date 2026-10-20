import type { Metadata } from "next";
import { ListBoard } from "@beaulab/ui-admin";

export const metadata: Metadata = { title: "의료진 프로필 | 뷰랩 병의원 관리자" };

export default function DoctorProfilesPage() {
  return (
    <ListBoard>
      <p role="status" className="py-16 text-center text-xs text-gray-500">
        의료진 프로필 준비 중입니다.
      </p>
    </ListBoard>
  );
}
