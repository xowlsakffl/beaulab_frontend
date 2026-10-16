"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, InputField, Label, Spinner } from "@beaulab/ui-admin";
import { AuthFormPanel, SignInForm, type SignInFormValues } from "@beaulab/ui-admin/components/auth";
import { login } from "@/lib/common/auth/session";
import { TotpCodeInput, useChallengeExpired } from "@/components/account-staff/TotpCodeInput";
import { RecoveryCodes, TotpEnrollment } from "@/components/account-staff/TotpEnrollment";
import {
  assertActiveChallenge,
  isStaffLoginResponse,
  securityError,
  securityFieldError,
  securityPost,
  type LoginChallenge,
  type StaffLoginResponse,
  type Enrollment,
  type EnrollmentResult,
} from "@/lib/account-staff/security";
import {
  ADMIN_ROUTE_PERMISSION_RULES,
  canAccessRoute,
  resolveRoutePermissionRule,
} from "@/lib/common/routing/route-permissions";

export default function LoginPageClient({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [challenge, setChallenge] = useState<LoginChallenge | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const pending = useRef<{ resolve: (data: StaffLoginResponse) => void; reject: (error: Error) => void } | null>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      pending.current?.reject(new Error("로그인이 취소되었습니다."));
      pending.current = null;
    };
  }, []);
  function cancelChallenge() {
    pending.current?.reject(new Error("로그인이 취소되었습니다."));
    pending.current = null;
    setChallenge(null);
  }
  async function handleSubmit({ identifier, password }: SignInFormValues) {
    if (!identifier || !password) throw new Error("아이디와 비밀번호를 입력해 주세요.");
    const session = await login({ nickname: identifier, password }, (next) => {
      if (!active.current) return Promise.reject(new Error("로그인이 취소되었습니다."));
      setChallenge(next);
      return new Promise<StaffLoginResponse>((resolve, reject) => {
        pending.current = { resolve, reject };
      });
    });
    if (!active.current) return;
    const rule = resolveRoutePermissionRule(
      new URL(nextPath, window.location.origin).pathname,
      ADMIN_ROUTE_PERMISSION_RULES,
    );
    router.replace(canAccessRoute(session.auth?.permissions ?? [], rule) ? nextPath : "/admin-settings/profile");
    router.refresh();
  }
  if (codes)
    return (
      <AuthFormPanel title="인증 앱 등록 완료">
        <RecoveryCodes
          codes={codes}
          onDone={() => {
            setCodes(null);
            setEnrollment(null);
            router.replace("/login");
          }}
        />
      </AuthFormPanel>
    );
  if (enrollment)
    return (
      <AuthFormPanel title="인증 앱 다시 등록" description="인증 앱으로 QR 코드를 스캔한 뒤 인증 코드를 입력해 주세요.">
        <TotpEnrollment
          enrollment={enrollment}
          onComplete={(code) =>
            securityPost<EnrollmentResult>("/auth/enrollment/complete", { challenge_id: enrollment.challenge_id, code })
          }
          onCompleted={(result) => {
            setEnrollment(null);
            setCodes(result.recovery_codes);
          }}
          onCancel={() => setEnrollment(null)}
        />
      </AuthFormPanel>
    );
  if (challenge)
    return (
      <LoginVerification
        challenge={challenge}
        onCancel={cancelChallenge}
        onVerified={(result) => {
          pending.current?.resolve(result);
          pending.current = null;
        }}
        onRecovery={(result) => {
          cancelChallenge();
          setEnrollment(result);
        }}
      />
    );
  return (
    <SignInForm
      title="뷰랩 관리자 로그인"
      description="아이디와 비밀번호를 입력해 뷰랩 관리자에 로그인하세요!"
      identifierLabel="아이디"
      identifierPlaceholder="아이디를 입력하세요."
      identifierType="text"
      passwordPlaceholder="비밀번호를 입력하세요."
      submitText="로그인"
      forgotPasswordHref="/password-reset"
      hideSocialButtons
      onSubmit={handleSubmit}
    />
  );
}

function LoginVerification({
  challenge,
  onCancel,
  onVerified,
  onRecovery,
}: {
  challenge: LoginChallenge;
  onCancel: () => void;
  onVerified: (data: StaffLoginResponse) => void;
  onRecovery: (data: Enrollment) => void;
}) {
  const [recovery, setRecovery] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const recoveryInput = useRef<HTMLInputElement>(null);
  const restoreRecoveryFocus = useRef(false);
  const locked = useRef(false);
  const active = useRef(true);
  const expired = useChallengeExpired(challenge.expires_at);
  const verificationError = expired ? "인증 시간이 만료되었습니다. 다시 로그인해 주세요." : (codeError ?? error);
  useEffect(() => {
    if (!busy && restoreRecoveryFocus.current) {
      restoreRecoveryFocus.current = false;
      recoveryInput.current?.focus({ preventScroll: true });
      recoveryInput.current?.select();
    }
  }, [busy]);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function submit(nextCode: string) {
    if (locked.current) return;
    if (recovery ? !nextCode.trim() : !/^\d{6}$/.test(nextCode)) {
      setCodeError(recovery ? "복구 코드를 입력해 주세요." : "6자리 숫자를 입력해 주세요.");
      return;
    }
    locked.current = true;
    setBusy(true);
    setError(null);
    setCodeError(null);
    try {
      assertActiveChallenge(challenge.expires_at);
      if (recovery) {
        const result = await securityPost<Enrollment>("/auth/recovery", {
          challenge_id: challenge.challenge_id,
          recovery_code: nextCode.trim(),
        });
        if (!result.enrollment_required) throw new Error("인증 앱 등록 요청을 확인하지 못했습니다.");
        if (active.current) onRecovery(result);
      } else {
        const result = await securityPost<StaffLoginResponse>("/auth/two-factor", {
          challenge_id: challenge.challenge_id,
          code: nextCode,
        });
        if (!isStaffLoginResponse(result)) throw new Error("로그인 인증을 완료하지 못했습니다.");
        if (active.current) onVerified(result);
      }
    } catch (failure) {
      if (active.current) {
        const fieldError = securityFieldError(failure, recovery ? "recovery_code" : "code");
        setCodeError(fieldError);
        setError(fieldError ? null : securityError(failure));
        if (recovery) restoreRecoveryFocus.current = true;
        else setCode("");
        setBusy(false);
      }
      locked.current = false;
    }
  }
  return (
    <AuthFormPanel
      title={recovery ? "인증 앱 분실 복구" : "2단계 인증"}
      onBackToLogin={onCancel}
      backDisabled={busy}
      description={
        recovery
          ? "보관한 복구 코드로 새 인증 앱을 등록합니다. 복구 코드도 없으면 보안 관리자에게 재등록 메일을 요청해 주세요."
          : "등록한 인증 앱에 표시된 코드를 입력해 주세요."
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit(code);
        }}
        className="space-y-3"
      >
        {recovery ? (
          <div>
            <Label htmlFor="recovery-code">복구 코드</Label>
            <InputField
              id="recovery-code"
              ref={recoveryInput}
              type="password"
              density="comfortable"
              autoComplete="off"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                setCodeError(null);
              }}
              error={!!verificationError}
              hint={verificationError ?? undefined}
              readOnly={busy}
              disabled={expired}
              required
              maxLength={128}
            />
          </div>
        ) : (
          <TotpCodeInput
            value={code}
            onChange={(value) => {
              setCode(value);
              setCodeError(null);
            }}
            error={verificationError}
            onComplete={(value) => void submit(value)}
            disabled={expired}
            pending={busy}
          />
        )}
        {recovery && (
          <Button
            type="submit"
            variant="brand"
            size="auth"
            className="w-full"
            disabled={busy || expired || !code.trim()}
          >
            {busy ? <Spinner className="size-5 text-white" label="인증 중" /> : "인증 확인"}
          </Button>
        )}
        {challenge.recovery_available && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy || expired}
              className="text-sm text-brand-500 disabled:text-gray-400"
              onClick={() => {
                setRecovery(!recovery);
                setCode("");
                setError(null);
                setCodeError(null);
              }}
            >
              {recovery ? "인증 앱 코드 사용" : "인증 앱을 분실했나요?"}
            </button>
          </div>
        )}
      </form>
    </AuthFormPanel>
  );
}
