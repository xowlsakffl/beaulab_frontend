"use client";

import { useEffect, useState } from "react";
import { Button, LockKeyhole, RefreshCw, SpinnerBlock, useGlobalAlert } from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { securityError, type PersonalSecurityOverview } from "@/lib/account-staff/security";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { StaffSecurityDialog, type StaffSecurityDialogKind } from "./StaffSecurityDialog";

export function ProfileSecuritySection() {
  const [data, setData] = useState<PersonalSecurityOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const { showAlert } = useGlobalAlert();
  const [dialog, setDialog] = useState<Extract<StaffSecurityDialogKind, { kind: "enrollment" | "codes" }> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await api.get<PersonalSecurityOverview>(
          "/profile/security",
          {},
          { signal: controller.signal },
        );
        if (!response.success) throw new Error(securityError(response));
        if (!controller.signal.aborted) {
          setData(response.data);
          setError(null);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(securityError(failure));
      }
    })();
    return () => controller.abort();
  }, [revision]);

  return (
    <section id="two-factor" aria-labelledby="profile-security-title" className="scroll-mt-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="profile-security-title" className="flex items-center gap-3 text-sm text-gray-700">
          <LockKeyhole className="size-4 text-brand-500" aria-hidden />
          2단계 인증
        </h2>
        {data && (
          <div className="flex flex-wrap gap-2">
            {data.credential && (
              <Button size="filter" variant="outline" onClick={() => setDialog({ kind: "codes" })}>
                복구 코드 재발급
              </Button>
            )}
            <Button size="filter" variant="outline" onClick={() => setDialog({ kind: "enrollment" })}>
              {data.credential ? "인증 앱 교체" : "인증 앱 등록"}
            </Button>
          </div>
        )}
      </div>
      {error && (
        <div className="mb-4 flex items-center gap-3">
          <ActionErrorBanner message={error} />
          <Button size="filter" variant="outline" onClick={() => setRevision((value) => value + 1)}>
            <RefreshCw className="size-3.5" />
            다시 불러오기
          </Button>
        </div>
      )}
      {!data && !error && <SpinnerBlock className="min-h-8" label="내 인증 정보 불러오는 중" />}
      {dialog && data && (
        <StaffSecurityDialog
          dialog={dialog}
          credential={data.credential}
          onClose={() => setDialog(null)}
          onSaved={() => {
            showAlert({
              variant: "success",
              title: dialog.kind === "codes" ? "복구 코드 재발급" : "인증 앱 등록",
              message: dialog.kind === "codes" ? "복구 코드를 재발급했습니다." : "인증 앱을 등록했습니다.",
            });
            setRevision((value) => value + 1);
          }}
          onRefresh={() => setRevision((value) => value + 1)}
        />
      )}
    </section>
  );
}
