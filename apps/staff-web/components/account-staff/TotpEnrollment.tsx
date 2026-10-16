"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Button, Check, FormCheckbox, Copy, Label } from "@beaulab/ui-admin";
import { FormNoticeList } from "@/components/common/FormNoticeList";
import {
  assertActiveChallenge,
  securityError,
  securityFieldError,
  type Enrollment,
  type EnrollmentResult,
} from "@/lib/account-staff/security";
import { TotpCodeInput, useChallengeExpired } from "./TotpCodeInput";

export function TotpEnrollment({
  enrollment,
  onComplete,
  onCompleted,
  onCancel,
  onBusyChange,
}: {
  enrollment: Enrollment;
  onComplete: (code: string) => Promise<EnrollmentResult>;
  onCompleted: (result: EnrollmentResult) => void;
  onCancel: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const active = useRef(true);
  const locked = useRef(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const expired = useChallengeExpired(enrollment.expires_at);
  useEffect(() => {
    active.current = true;
    let disposed = false;
    if (canvas.current)
      void QRCode.toCanvas(canvas.current, enrollment.otpauth_uri, { width: 208, margin: 4 }).catch(() => {
        if (!disposed) setQrError(true);
      });
    return () => {
      disposed = true;
      active.current = false;
    };
  }, [enrollment.otpauth_uri]);
  async function submit(nextCode: string) {
    if (locked.current) return;
    if (!/^\d{6}$/.test(nextCode)) {
      setCodeError("6자리 숫자를 입력해 주세요.");
      return;
    }
    locked.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    setCodeError(null);
    try {
      assertActiveChallenge(enrollment.expires_at);
      const result = await onComplete(nextCode);
      if (!result.completed || !Array.isArray(result.recovery_codes))
        throw new Error("등록 결과를 확인하지 못했습니다.");
      if (active.current) onCompleted(result);
    } catch (failure) {
      if (active.current) {
        const fieldError = securityFieldError(failure, "code");
        setCodeError(fieldError);
        setError(fieldError ? null : securityError(failure));
        setCode("");
      }
    } finally {
      locked.current = false;
      if (active.current) {
        setBusy(false);
        onBusyChange?.(false);
      }
    }
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit(code);
      }}
      className="space-y-5"
    >
      {!expired && (
        <>
          <div className="flex justify-center rounded-md border border-gray-200 bg-gray-50 py-3">
            <canvas
              ref={canvas}
              width={208}
              height={208}
              role="img"
              aria-label="인증 앱 등록용 QR 코드"
              className="size-52 max-w-full rounded-md"
            />
          </div>
          {qrError && (
            <p role="alert" className="text-xs text-error-500">
              QR 코드를 표시하지 못했습니다. 아래 등록 키를 사용해 주세요.
            </p>
          )}
          <div>
            <Label>등록 키</Label>
            <div className="flex items-center gap-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
              <code className="font-mono min-w-0 flex-1 text-[13px] leading-5 break-all text-gray-800 select-all">
                {enrollment.secret}
              </code>
              <SecurityCopyButton value={enrollment.secret} label="등록 키 복사" onError={setError} />
            </div>
          </div>
        </>
      )}
      <TotpCodeInput
        value={code}
        onChange={(value) => {
          setCode(value);
          setCodeError(null);
        }}
        error={expired ? "등록 시간이 만료되었습니다. 처음부터 다시 진행해 주세요." : (codeError ?? error)}
        onComplete={(value) => void submit(value)}
        disabled={expired}
        pending={busy}
      />
      {expired && (
        <div className="flex justify-end">
          <Button type="button" size="filter" variant="outline" disabled={busy} onClick={onCancel}>
            다시 시작
          </Button>
        </div>
      )}
    </form>
  );
}

export function RecoveryCodes({
  codes,
  onDone,
  doneLabel = "로그인으로 돌아가기",
}: {
  codes: string[];
  onDone: () => void;
  doneLabel?: string;
}) {
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <FormNoticeList
        items={["각 코드는 한 번만 사용할 수 있습니다.", "이 화면을 닫으면 복구 코드를 다시 확인할 수 없습니다."]}
      />
      <div className="rounded-md border border-gray-200 bg-gray-50 px-3 pt-3 pb-2">
        <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          {codes.map((code) => (
            <li key={code} className="font-mono text-[13px] leading-5 break-all text-gray-800 select-all">
              {code}
            </li>
          ))}
        </ul>
        <div className="mt-1 flex justify-end">
          <SecurityCopyButton value={codes.join("\n")} label="복구 코드 전체 복사" onError={setError} />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-xs text-error-500">
          {error}
        </p>
      )}
      <FormCheckbox
        size="sm"
        checked={saved}
        onChange={setSaved}
        label="복구 코드를 안전한 곳에 보관했습니다."
        labelClassName="text-[13px] font-normal text-gray-700"
      />
      <div className="flex justify-end">
        <Button type="button" size="filter" variant="brand" disabled={!saved} onClick={onDone}>
          {doneLabel}
        </Button>
      </div>
    </div>
  );
}

function SecurityCopyButton({
  value,
  label,
  onError,
}: {
  value: string;
  label: string;
  onError: (error: string | null) => void;
}) {
  const [copied, setCopied] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [copied]);
  async function copy() {
    onError(null);
    try {
      await navigator.clipboard.writeText(value);
      if (active.current) setCopied(true);
    } catch {
      if (active.current) onError("복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.");
    }
  }
  return (
    <button
      type="button"
      className="inline-flex size-8 shrink-0 items-center justify-center text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      aria-label={copied ? "복사 완료" : label}
      title={copied ? "복사 완료" : label}
      onClick={() => void copy()}
    >
      {copied ? <Check className="size-3.5 text-brand-500" /> : <Copy className="size-3.5" />}
      <span className="sr-only" role="status">
        {copied ? "복사 완료" : ""}
      </span>
    </button>
  );
}
