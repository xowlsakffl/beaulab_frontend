"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, InputField, Label, SpinnerBlock } from "@beaulab/ui-admin";
import { AuthFormPanel } from "@beaulab/ui-admin/components/auth";
import { RecoveryCodes, TotpEnrollment } from "@/components/account-staff/TotpEnrollment";
import { useChallengeExpired } from "@/components/account-staff/TotpCodeInput";
import { staffPasswordError } from "@/lib/account-staff/form";
import {
  assertActiveChallenge,
  securityError,
  securityFieldError,
  securityPost,
  type Invitation,
  type Enrollment,
  type EnrollmentResult,
} from "@/lib/account-staff/security";

export default function StaffInvitationClient() {
  const router = useRouter();
  const token = useRef<string | null>(null);
  const inspect = useRef<Promise<Invitation> | null>(null);
  const active = useRef(true);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    active.current = true;
    let disposed = false;
    if (token.current === null) {
      token.current = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
    if (!token.current) {
      router.replace("/error/419");
    } else {
      if (!inspect.current)
        inspect.current = securityPost<Invitation>("/auth/invitation/inspect", { token: token.current });
      void inspect.current
        .then((result) => {
          if (!disposed) setInvitation(result);
        })
        .catch((failure) => {
          if (disposed) return;
          if (securityFieldError(failure, "token")) router.replace("/error/419");
          else setError(securityError(failure));
        });
    }
    return () => {
      disposed = true;
      active.current = false;
    };
  }, [router]);
  function backToLogin() {
    token.current = "";
    setCodes(null);
    setEnrollment(null);
    router.replace("/login");
  }
  if (codes)
    return (
      <AuthFormPanel title="인증 앱 등록 완료">
        <RecoveryCodes codes={codes} onDone={backToLogin} />
      </AuthFormPanel>
    );
  if (completed)
    return (
      <AuthFormPanel title="직원 등록 완료">
        <Button variant="brand" className="w-full" onClick={backToLogin}>
          로그인으로 돌아가기
        </Button>
      </AuthFormPanel>
    );
  if (enrollment)
    return (
      <AuthFormPanel title="인증 앱 등록" description="인증 앱으로 QR 코드를 스캔한 뒤 인증 코드를 입력해 주세요.">
        <TotpEnrollment
          enrollment={enrollment}
          onComplete={(code) =>
            securityPost<EnrollmentResult>("/auth/enrollment/complete", { challenge_id: enrollment.challenge_id, code })
          }
          onCompleted={(result) => {
            token.current = "";
            setEnrollment(null);
            setCodes(result.recovery_codes);
          }}
          onCancel={backToLogin}
        />
      </AuthFormPanel>
    );
  if (!invitation && !error)
    return (
      <AuthFormPanel>
        <SpinnerBlock label="초대 확인 중" />
      </AuthFormPanel>
    );
  return (
    <AuthFormPanel
      title={invitation?.purpose === "recovery" ? "인증 앱 재등록" : "직원 초대 링크"}
      description={
        invitation?.purpose === "recovery"
          ? "현재 비밀번호를 확인한 후 새 인증 앱을 등록해 주세요."
          : invitation?.requires_totp
            ? "계정에서 사용할 비밀번호를 설정한 후 인증 앱을 등록해 주세요."
            : "계정에서 사용할 비밀번호를 설정해 직원 등록을 완료해 주세요."
      }
      loginHref="/login"
    >
      {!invitation ? (
        error ? (
          <p role="alert" className="text-xs text-error-500">
            {error}
          </p>
        ) : (
          <SpinnerBlock label="초대 확인 중" />
        )
      ) : (
        <InvitationPassword
          invitation={invitation}
          onStart={async (password, confirmation) => {
            const result = await securityPost<Enrollment | { completed: true }>("/auth/invitation/start", {
              token: token.current,
              password,
              ...(invitation.purpose === "invitation" ? { password_confirmation: confirmation } : {}),
            });
            if (!active.current) return;
            token.current = "";
            if ("enrollment_required" in result && result.enrollment_required) setEnrollment(result);
            else if ("completed" in result && result.completed) setCompleted(true);
            else throw new Error("등록 결과를 확인하지 못했습니다.");
          }}
        />
      )}
    </AuthFormPanel>
  );
}

function InvitationPassword({
  invitation,
  onStart,
}: {
  invitation: Invitation;
  onStart: (password: string, confirmation: string) => Promise<void>;
}) {
  const router = useRouter();
  const recovery = invitation.purpose === "recovery";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const locked = useRef(false);
  const expired = useChallengeExpired(invitation.expires_at);
  useEffect(() => {
    if (expired && !busy) router.replace("/error/419");
  }, [expired, busy, router]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    setError(null);
    setPasswordError(null);
    setConfirmationError(null);
    try {
      assertActiveChallenge(invitation.expires_at);
      if (!password) {
        setPasswordError("비밀번호를 입력해 주세요.");
        return;
      }
      if (!recovery) {
        const invalid = staffPasswordError(password);
        if (invalid) {
          setPasswordError(invalid);
          return;
        }
        if (password !== confirmation) {
          setConfirmationError("비밀번호가 일치하지 않습니다.");
          return;
        }
      }
      locked.current = true;
      setBusy(true);
      await onStart(password, confirmation);
      setPassword("");
      setConfirmation("");
    } catch (failure) {
      if (securityFieldError(failure, "token")) {
        router.replace("/error/419");
        return;
      }
      const nextPasswordError = securityFieldError(failure, "password");
      const nextConfirmationError = securityFieldError(failure, "password_confirmation");
      setPasswordError(nextPasswordError);
      setConfirmationError(nextConfirmationError);
      setError(nextPasswordError || nextConfirmationError ? null : securityError(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  if (expired) return <SpinnerBlock label="만료 안내로 이동 중" />;
  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-5">
      <div>
        <Label htmlFor="invitation-identifier">아이디</Label>
        <InputField
          id="invitation-identifier"
          value={invitation.nickname}
          density="comfortable"
          disabled
          className="bg-gray-50"
        />
      </div>
      <div>
        <Label htmlFor="invitation-password">{recovery ? "현재 비밀번호" : "새 비밀번호"}</Label>
        <InputField
          id="invitation-password"
          type="password"
          density="comfortable"
          autoComplete={recovery ? "current-password" : "new-password"}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setPasswordError(null);
          }}
          error={!!passwordError}
          hint={passwordError ?? undefined}
          required
          disabled={busy || expired}
          maxLength={recovery ? 255 : 72}
        />
      </div>
      {!recovery && (
        <div>
          <Label htmlFor="invitation-confirmation">비밀번호 확인</Label>
          <InputField
            id="invitation-confirmation"
            type="password"
            density="comfortable"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => {
              setConfirmation(event.target.value);
              setConfirmationError(null);
            }}
            error={!!confirmationError}
            hint={confirmationError ?? undefined}
            required
            disabled={busy || expired}
            maxLength={72}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-error-500">
          {error}
        </p>
      )}
      <Button type="submit" variant="brand" size="auth" className="w-full" disabled={busy || expired}>
        {busy ? "확인 중..." : invitation.requires_totp || recovery ? "인증 앱 등록" : "직원 등록 완료"}
      </Button>
    </form>
  );
}
