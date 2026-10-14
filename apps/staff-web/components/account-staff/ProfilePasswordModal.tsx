"use client";

import React from "react";
import { createPortal } from "react-dom";
import { broadcastAuthChange } from "@beaulab/auth";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  Eye,
  EyeOff,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { clearLocalSession } from "@/lib/common/auth/session";
import { profileFieldErrors } from "@/lib/account-staff/profile";
import { staffPasswordError } from "@/lib/account-staff/form";
import { staffError } from "@/lib/account-staff/api";

const fields = [
  { key: "current_password", label: "현재 비밀번호", autoComplete: "current-password" },
  { key: "password", label: "새 비밀번호", autoComplete: "new-password" },
  { key: "password_confirmation", label: "새 비밀번호 확인", autoComplete: "new-password" },
] as const;

export function ProfilePasswordModal({ onClose }: { onClose: () => void }) {
  const [draft, setDraft] = React.useState({ current_password: "", password: "", password_confirmation: "" });
  const [visible, setVisible] = React.useState<Record<string, boolean>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const savingRef = React.useRef(false);
  const formRef = React.useRef<HTMLFormElement>(null);
  const mounted = React.useRef(false);
  const { showAlert } = useGlobalAlert();

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function focusError() {
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus(),
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (savingRef.current) return;
    const nextErrors: Record<string, string> = {};
    if (!draft.current_password) nextErrors.current_password = "현재 비밀번호를 입력해 주세요.";
    const passwordError = staffPasswordError(draft.password);
    if (passwordError) nextErrors.password = passwordError;
    else if (draft.password === draft.current_password)
      nextErrors.password = "현재 비밀번호와 다른 비밀번호를 입력해 주세요.";
    if (!draft.password_confirmation) nextErrors.password_confirmation = "새 비밀번호를 한 번 더 입력해 주세요.";
    else if (draft.password !== draft.password_confirmation)
      nextErrors.password_confirmation = "비밀번호가 일치하지 않습니다.";
    setErrors(nextErrors);
    setError(null);
    if (Object.keys(nextErrors).length) {
      focusError();
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const response = await api.patch<{ message: string }>("/password", draft);
      if (!isApiSuccess(response)) {
        if (mounted.current) {
          const fieldErrors = profileFieldErrors(response.error);
          setErrors(fieldErrors);
          setError(Object.keys(fieldErrors).length ? null : response.error.message);
          focusError();
        }
        return;
      }
      clearLocalSession();
      broadcastAuthChange("staff");
      showAlert({
        variant: "success",
        title: "비밀번호 변경",
        message: "비밀번호가 변경되었습니다. 다시 로그인해 주세요.",
      });
      window.location.replace("/login");
    } catch (failure) {
      if (mounted.current) {
        setError(staffError(failure));
        focusError();
      }
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  return createPortal(
    <Modal
      isOpen
      onClose={() => {
        if (!savingRef.current) onClose();
      }}
      className="max-w-lg"
    >
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>비밀번호 변경</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <form ref={formRef} onSubmit={(event) => void submit(event)} noValidate>
            <div className="space-y-5">
              {fields.map(({ key, label, autoComplete }) => (
                <div key={key}>
                  <Label htmlFor={`profile-${key}`}>{label}</Label>
                  <div className="relative">
                    <InputField
                      id={`profile-${key}`}
                      name={key}
                      autoComplete={autoComplete}
                      type={visible[key] ? "text" : "password"}
                      value={draft[key]}
                      disabled={saving}
                      maxLength={key === "current_password" ? 255 : 72}
                      className="pr-11"
                      error={Boolean(errors[key])}
                      hint={errors[key] ?? (key === "password" ? "영문·숫자를 포함한 12~72자" : undefined)}
                      onChange={(event) => setDraft((value) => ({ ...value, [key]: event.target.value }))}
                    />
                    <button
                      type="button"
                      aria-label={`${label} ${visible[key] ? "숨기기" : "보기"}`}
                      title={`${label} ${visible[key] ? "숨기기" : "보기"}`}
                      aria-pressed={Boolean(visible[key])}
                      disabled={saving}
                      className="absolute top-0 right-2 z-10 flex size-8 cursor-pointer items-center justify-center text-gray-400 hover:text-gray-600 disabled:cursor-not-allowed"
                      onClick={() => setVisible((value) => ({ ...value, [key]: !value[key] }))}
                    >
                      {visible[key] ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500">변경 후 모든 기기에서 다시 로그인해야 합니다.</p>
            {error && (
              <p role="alert" tabIndex={-1} className="mt-3 text-sm text-error-500">
                {error}
              </p>
            )}
            <ModalFooter>
              <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onClose}>
                취소
              </Button>
              <Button type="submit" variant="brand" size="sm" disabled={saving}>
                {saving ? "변경 중" : "변경"}
              </Button>
            </ModalFooter>
          </form>
        </ModalBody>
      </ModalPanel>
    </Modal>,
    document.body,
  );
}
