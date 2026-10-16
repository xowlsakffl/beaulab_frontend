"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Button,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
} from "@beaulab/ui-admin";
import {
  securityPost,
  securityError,
  securityFieldError,
  type PersonalSecurityOverview,
  type SecurityOverview,
  type Enrollment,
  type EnrollmentResult,
} from "@/lib/account-staff/security";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { FormNoticeList } from "@/components/common/FormNoticeList";
import { TotpCodeInput } from "./TotpCodeInput";
import { RecoveryCodes, TotpEnrollment } from "./TotpEnrollment";

export type StaffSecurityDialogKind =
  | { kind: "enrollment" }
  | { kind: "codes" }
  | { kind: "policy"; enabled: boolean }
  | { kind: "recovery"; id: number; name: string; email: string };

export function StaffSecurityDialog({
  dialog,
  credential,
  policy,
  onClose,
  onSaved,
  onRefresh,
}: {
  dialog: StaffSecurityDialogKind;
  credential: PersonalSecurityOverview["credential"];
  policy?: Pick<SecurityOverview, "version" | "can_manage_policy">;
  onClose: () => void;
  onSaved: (message?: string) => void;
  onRefresh: () => void;
}) {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const locked = useRef(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const manage = dialog.kind === "policy" || dialog.kind === "recovery";
  const needsCode = !manage && (dialog.kind === "codes" || !!credential);
  const needsPassword = dialog.kind === "enrollment" && !credential;
  const title = codes
    ? "복구 코드 보관"
    : dialog.kind === "enrollment"
      ? credential
        ? "인증 앱 교체"
        : "인증 앱 등록"
      : dialog.kind === "codes"
        ? "복구 코드 재발급"
        : dialog.kind === "recovery"
          ? "재등록 메일 발송"
          : `전체 2단계 인증 ${dialog.enabled ? "사용" : "해제"}`;
  function completed(result: EnrollmentResult) {
    setEnrollment(null);
    setCodes(result.recovery_codes);
    locked.current = false;
    setBusy(false);
  }
  async function submit(nextCode = code) {
    if (locked.current) return;
    setError(null);
    setCodeError(null);
    setPasswordError(null);
    if (manage && !policy?.can_manage_policy) {
      setError("보안 관리 권한이 없습니다.");
      return;
    }
    if (needsPassword && !password) {
      setPasswordError("현재 비밀번호를 입력해 주세요.");
      return;
    }
    if (needsCode && !/^\d{6}$/.test(nextCode)) {
      setCodeError("인증 코드를 확인해 주세요.");
      return;
    }
    locked.current = true;
    setBusy(true);
    try {
      if (dialog.kind === "enrollment") {
        const result = await securityPost<Enrollment>("/security/enrollment", {
          ...(needsPassword ? { password } : {}),
          ...(needsCode ? { code: nextCode } : {}),
        });
        if (!result.enrollment_required) throw new Error("인증 앱 등록 요청을 확인하지 못했습니다.");
        if (active.current) setEnrollment(result);
      } else if (dialog.kind === "codes") {
        const result = await securityPost<EnrollmentResult>("/security/recovery-codes", { code: nextCode });
        if (!result.completed || !Array.isArray(result.recovery_codes))
          throw new Error("발급 결과를 확인하지 못했습니다.");
        if (active.current) completed(result);
      } else {
        const result = await securityPost<{ completed: true; message?: string }>(
          dialog.kind === "policy" ? "/security/policy" : "/security/recovery",
          {
            ...(dialog.kind === "policy"
              ? { enabled: dialog.enabled, version: policy?.version }
              : { target_id: dialog.id }),
          },
        );
        if (!result.completed) throw new Error("처리 결과를 확인하지 못했습니다.");
        if (active.current) {
          onSaved(result.message);
          onClose();
        }
      }
      if (active.current) {
        setPassword("");
        setCode("");
      }
    } catch (failure) {
      if (active.current) {
        const nextCodeError = securityFieldError(failure, "code");
        const nextPasswordError = securityFieldError(failure, "password");
        setCodeError(nextCodeError);
        setPasswordError(nextPasswordError);
        setError(nextCodeError || nextPasswordError ? null : securityError(failure));
        setCode("");
        if (manage) onRefresh();
      }
    } finally {
      locked.current = false;
      if (active.current) setBusy(false);
    }
  }
  return createPortal(
    <Modal
      isOpen
      aria-label={title}
      showCloseButton={!codes}
      className={manage || codes ? "max-w-md" : "max-w-sm"}
      onClose={() => {
        if (!locked.current && !codes) onClose();
      }}
    >
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>{title}</ModalTitle>
        </ModalHeader>
        <ModalBody>
          {codes ? (
            <RecoveryCodes
              codes={codes}
              onDone={() => {
                onSaved();
                onClose();
              }}
              doneLabel="확인"
            />
          ) : enrollment ? (
            <TotpEnrollment
              enrollment={enrollment}
              onComplete={(nextCode) =>
                securityPost<EnrollmentResult>("/security/enrollment/complete", {
                  challenge_id: enrollment.challenge_id,
                  code: nextCode,
                })
              }
              onCompleted={completed}
              onCancel={onClose}
              onBusyChange={(pending) => {
                locked.current = pending;
                setBusy(pending);
              }}
            />
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
              className="space-y-5"
            >
              {dialog.kind === "policy" && (
                <p className="text-sm leading-6 text-gray-700">
                  {dialog.enabled
                    ? "모든 직원의 새 로그인에 인증 앱 코드가 필요합니다. 미등록 직원은 보안 관리자의 재등록 메일이 필요합니다."
                    : "전체 직원이 비밀번호만으로 로그인할 수 있게 됩니다."}
                </p>
              )}
              {dialog.kind === "recovery" && (
                <p className="text-sm leading-6 text-gray-700">
                  직원 이메일 계정으로 2단계 인증 재등록 링크를 발송합니다.
                </p>
              )}
              {dialog.kind === "codes" && <FormNoticeList items={["재발급하면 기존 복구 코드는 만료됩니다."]} />}
              {needsPassword && (
                <div>
                  <Label htmlFor="security-password">현재 비밀번호</Label>
                  <InputField
                    id="security-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setPasswordError(null);
                    }}
                    error={!!passwordError}
                    hint={passwordError ?? undefined}
                    required
                    maxLength={255}
                    disabled={busy}
                  />
                </div>
              )}
              {needsCode && (
                <TotpCodeInput
                  value={code}
                  onChange={(value) => {
                    setCode(value);
                    setCodeError(null);
                  }}
                  error={codeError ?? error}
                  onComplete={(value) => void submit(value)}
                  pending={busy}
                />
              )}
              {!needsCode && <ActionErrorBanner message={error} />}
              {!needsCode && (
                <ModalFooter>
                  <Button type="submit" variant="brand" size="filter" disabled={busy}>
                    {busy
                      ? dialog.kind === "recovery"
                        ? "발송 중..."
                        : manage
                          ? "변경 중..."
                          : "확인 중..."
                      : dialog.kind === "recovery"
                        ? "발송"
                        : manage
                          ? "변경"
                          : "확인"}
                  </Button>
                </ModalFooter>
              )}
            </form>
          )}
        </ModalBody>
      </ModalPanel>
    </Modal>,
    document.body,
  );
}
