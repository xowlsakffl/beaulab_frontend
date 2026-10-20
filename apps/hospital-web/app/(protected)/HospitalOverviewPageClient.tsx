"use client";

import { useHospitalSession } from "@/hooks/common/useHospitalSession";
import { HospitalStatusBadge } from "@/components/common/HospitalStatusBadge";
import { ListBoard } from "@beaulab/ui-admin";

export default function HospitalOverviewPageClient({ title = "병의원 정보" }: { title?: string }) {
  const { session } = useHospitalSession();
  const hospital = session.profile.hospital;

  return (
    <ListBoard aria-labelledby="hospital-info-title">
      <h2 id="hospital-info-title" className="px-5 pt-5 text-sm font-semibold text-gray-900">
        {title}
      </h2>
      {hospital ? (
        <dl className="grid gap-x-8 gap-y-6 p-5 sm:grid-cols-2 xl:grid-cols-3">
          <div className="sm:col-span-2 xl:col-span-3">
            <dt className="text-xs text-gray-500">병의원명</dt>
            <dd className="mt-2 text-sm font-medium break-words text-gray-900">{hospital.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">병의원 번호</dt>
            <dd className="mt-2 text-sm text-gray-800">{hospital.id}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">병의원 상태</dt>
            <dd className="mt-2">
              <HospitalStatusBadge value={hospital.status} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">검수 상태</dt>
            <dd className="mt-2">
              <HospitalStatusBadge kind="review" value={hospital.allow_status} />
            </dd>
          </div>
        </dl>
      ) : (
        <p className="px-5 py-12 text-center text-sm text-gray-500">연결된 병의원 정보가 없습니다.</p>
      )}
    </ListBoard>
  );
}
