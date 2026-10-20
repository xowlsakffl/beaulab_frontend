"use client";

import { useHospitalSession } from "@/hooks/common/useHospitalSession";
import { HospitalStatusBadge } from "@/components/common/HospitalStatusBadge";
import { ListBoard } from "@beaulab/ui-admin";

function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function HospitalAccountPageClient() {
  const { session } = useHospitalSession();
  const { profile } = session;
  return (
    <ListBoard aria-labelledby="account-info-title">
      <h2 id="account-info-title" className="px-5 pt-5 text-sm font-semibold text-gray-900">
        계정 정보
      </h2>
      <dl className="grid gap-x-8 gap-y-6 p-5 text-sm sm:grid-cols-2 xl:grid-cols-3">
        <div className="min-w-0 space-y-2">
          <dt className="text-xs text-gray-500">아이디</dt>
          <dd className="break-all text-gray-800">{profile.nickname || "-"}</dd>
        </div>
        <div className="min-w-0 space-y-2">
          <dt className="text-xs text-gray-500">인증 이메일</dt>
          <dd className="break-all text-gray-800">{profile.email || "미등록"}</dd>
        </div>
        <div className="space-y-2">
          <dt className="text-xs text-gray-500">계정 상태</dt>
          <dd>
            <HospitalStatusBadge value={profile.status} kind="account" />
          </dd>
        </div>
        <div className="space-y-2">
          <dt className="text-xs text-gray-500">최근 로그인</dt>
          <dd className="text-gray-800">{formatDate(profile.last_login_at)}</dd>
        </div>
        <div className="space-y-2">
          <dt className="text-xs text-gray-500">계정 생성일</dt>
          <dd className="text-gray-800">{formatDate(profile.created_at)}</dd>
        </div>
      </dl>
    </ListBoard>
  );
}
