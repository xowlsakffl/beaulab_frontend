"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  Bell,
  Button,
  InputField,
  Label,
  LockKeyhole,
  Pencil,
  RefreshCw,
  Save,
  SpinnerBlock,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { getSession, subscribeStaffSession, updateStaffSession } from "@/lib/common/auth/session";
import { STAFF_ROLES, STAFF_STATUSES } from "@/lib/account-staff/types";
import { formatKoreaDateTime } from "@/lib/common/date-time";
import { profileFieldErrors, type MyProfileResponse, type MyStaffProfile } from "@/lib/account-staff/profile";
import { staffError } from "@/lib/account-staff/api";
import { ProfilePasswordModal } from "@/components/account-staff/ProfilePasswordModal";
import { ProfileSecuritySection } from "@/components/account-staff/ProfileSecuritySection";
import { NotificationSettingsModal } from "@/components/notification/NotificationSettingsModal";
import { useStaffNotifications } from "@/components/notification/NotificationProvider";
import { ListBoard } from "@/components/common/ListBoard";

export default function ProfilePageClient() {
  const session = React.useSyncExternalStore(subscribeStaffSession, getSession, () => null);
  const [profile, setProfile] = React.useState<MyStaffProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [revision, setRevision] = React.useState(0);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState({ name: "", phone: "" });
  const [saving, setSaving] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [modal, setModal] = React.useState<"password" | "notifications" | null>(null);
  const mounted = React.useRef(false);
  const savingRef = React.useRef(false);
  const formRef = React.useRef<HTMLFormElement>(null);
  const nameRef = React.useRef<HTMLInputElement>(null);
  const { showAlert } = useGlobalAlert();
  const { reloadPreferences } = useStaffNotifications();
  const canEdit = Boolean(session && profile?.status === "ACTIVE");

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const response = await api.get<MyProfileResponse>("/profile", {}, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(response.error.message);
        const { profile: next, roles, permissions } = response.data;
        const current = getSession();
        if (
          !current ||
          !updateStaffSession({ ...current, profile: next, auth: { ...current.auth, roles, permissions } })
        )
          return;
        setProfile(next);
        setEditing(false);
        setErrors({});
        setSaveError(null);
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(staffError(error));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [revision]);

  React.useEffect(() => {
    if (editing) nameRef.current?.focus();
  }, [editing]);

  function focusError() {
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
    });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!profile || !canEdit || savingRef.current) return;
    const name = draft.name.trim();
    const phone = draft.phone.replace(/[\s()-]/g, "");
    const nextErrors: Record<string, string> = {};
    if (!name) nextErrors.name = "이름을 입력해 주세요.";
    else if (name.length > 100) nextErrors.name = "이름은 100자 이내로 입력해 주세요.";
    if (phone !== (profile.phone ?? "") && phone && !/^0[0-9]{8,10}$/.test(phone))
      nextErrors.phone = "전화번호를 확인해 주세요.";
    setErrors(nextErrors);
    setSaveError(null);
    if (Object.keys(nextErrors).length) {
      focusError();
      return;
    }
    if (name === profile.name && phone === (profile.phone ?? "")) {
      setEditing(false);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const response = await api.patch<{ profile: MyStaffProfile }>("/profile", {
        version: profile.version,
        ...(name !== profile.name ? { name } : {}),
        ...(phone !== (profile.phone ?? "") ? { phone: phone || null } : {}),
      });
      if (!isApiSuccess(response)) {
        if (mounted.current) {
          const fields = profileFieldErrors(response.error);
          setErrors(fields);
          setSaveError(fields.version ?? (Object.keys(fields).length ? null : response.error.message));
          focusError();
        }
        return;
      }
      const current = getSession();
      if (!current || !updateStaffSession({ ...current, profile: response.data.profile })) return;
      if (mounted.current) {
        setProfile(response.data.profile);
        setEditing(false);
        showAlert({ variant: "success", title: "내 정보 저장", message: "내 정보가 수정되었습니다." });
      }
    } catch (error) {
      if (mounted.current) {
        setSaveError(staffError(error));
        focusError();
      }
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  if (loading)
    return (
      <ListBoard className="mx-auto w-full max-w-4xl">
        <SpinnerBlock className="min-h-[40vh]" label="내 정보 불러오는 중" />
      </ListBoard>
    );
  if (loadError || !profile)
    return (
      <ListBoard className="mx-auto flex min-h-[40vh] w-full max-w-4xl flex-col items-center justify-center gap-4">
        <p role="alert" className="text-sm text-error-500">
          {loadError ?? "내 정보를 불러오지 못했습니다."}
        </p>
        <Button variant="outline" size="sm" onClick={() => setRevision((value) => value + 1)}>
          <RefreshCw className="size-4" />
          다시 불러오기
        </Button>
      </ListBoard>
    );

  const role =
    session?.auth?.roles?.map((value) => STAFF_ROLES.find((item) => item.value === value)?.label ?? value).join(", ") ||
    "-";
  const status = STAFF_STATUSES.find((item) => item.value === profile.status)?.label ?? profile.status ?? "-";
  const initials =
    profile.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2) || "?";

  return (
    <ListBoard className="mx-auto w-full max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-5 py-5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-600"
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold break-words text-gray-900">{profile.name}</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-sm text-gray-500">{role}</p>
              <p className="text-xs text-gray-500">
                최근 로그인{" "}
                <span className="ml-2 text-gray-600">
                  {profile.last_login_at ? formatKoreaDateTime(profile.last_login_at) : "기록 없음"}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
      <form
        ref={formRef}
        onSubmit={(event) => void save(event)}
        noValidate
        className="border-b border-gray-200 px-5 py-5"
      >
        <div className="mb-5 flex min-h-8 items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-gray-900">기본정보</h2>
          {canEdit &&
            (editing ? (
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="filter"
                  variant="outline"
                  disabled={saving}
                  onClick={() => {
                    setEditing(false);
                    setErrors({});
                    setSaveError(null);
                  }}
                >
                  취소
                </Button>
                <Button type="submit" size="filter" variant="brand" disabled={saving || Boolean(errors.version)}>
                  <Save className="size-4" />
                  {saving ? "저장 중" : "저장"}
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="filter"
                variant="outline"
                onClick={() => {
                  setDraft({ name: profile.name, phone: profile.phone ?? "" });
                  setEditing(true);
                }}
              >
                <Pencil className="size-4" />
                수정
              </Button>
            ))}
        </div>
        {saveError && (
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <p role="alert" tabIndex={-1} className="text-sm text-error-500">
              {saveError}
            </p>
            {errors.version && (
              <Button type="button" size="sm" variant="outline" onClick={() => setRevision((value) => value + 1)}>
                <RefreshCw className="size-4" />
                최신 정보 불러오기
              </Button>
            )}
          </div>
        )}
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          <ProfileField label="이름" htmlFor={editing ? "profile-name" : undefined}>
            {editing ? (
              <InputField
                ref={nameRef}
                id="profile-name"
                value={draft.name}
                maxLength={100}
                disabled={saving}
                error={Boolean(errors.name)}
                hint={errors.name}
                onChange={(event) => setDraft((value) => ({ ...value, name: event.target.value }))}
              />
            ) : (
              profile.name
            )}
          </ProfileField>
          <ProfileField label="직원 ID">{profile.nickname}</ProfileField>
          <ProfileField label="부서">{profile.department}</ProfileField>
          <ProfileField label="직급">{profile.job_title}</ProfileField>
          <ProfileField label="전화번호" htmlFor={editing ? "profile-phone" : undefined}>
            {editing ? (
              <InputField
                id="profile-phone"
                type="tel"
                value={draft.phone}
                maxLength={20}
                disabled={saving}
                error={Boolean(errors.phone)}
                hint={errors.phone}
                onChange={(event) => setDraft((value) => ({ ...value, phone: event.target.value }))}
              />
            ) : (
              profile.phone
            )}
          </ProfileField>
          <ProfileField label="이메일">{profile.email}</ProfileField>
          <ProfileField label="역할">{role}</ProfileField>
          <ProfileField label="계정 상태">{status}</ProfileField>
        </div>
      </form>
      <section aria-labelledby="profile-settings-title" className="px-5 py-5">
        <h2 id="profile-settings-title" className="mb-2 text-sm font-semibold text-gray-900">
          계정 설정
        </h2>
        <div className="divide-y divide-gray-100">
          {canEdit && (
            <div className="flex items-center justify-between gap-4 py-4">
              <span className="flex items-center gap-3 text-sm text-gray-700">
                <LockKeyhole className="size-4 text-brand-500" aria-hidden />
                비밀번호
              </span>
              <Button type="button" size="filter" variant="outline" onClick={() => setModal("password")}>
                비밀번호 변경
              </Button>
            </div>
          )}
          <ProfileSecuritySection />
          <div className="flex items-center justify-between gap-4 py-4">
            <span className="flex items-center gap-3 text-sm text-gray-700">
              <Bell className="size-4 text-brand-500" aria-hidden />
              알림
            </span>
            <Button
              type="button"
              size="filter"
              variant="outline"
              onClick={() => {
                void reloadPreferences();
                setModal("notifications");
              }}
            >
              알림 수신 설정
            </Button>
          </div>
        </div>
      </section>
      {modal === "password" && <ProfilePasswordModal onClose={() => setModal(null)} />}
      {modal === "notifications" && <NotificationSettingsModal onClose={() => setModal(null)} />}
    </ListBoard>
  );
}

function ProfileField({ label, htmlFor, children }: { label: string; htmlFor?: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {htmlFor ? (
        <Label htmlFor={htmlFor} className="mb-0 text-xs font-semibold text-gray-500">
          {label}
        </Label>
      ) : (
        <p className="text-xs font-semibold text-gray-500">{label}</p>
      )}
      {htmlFor ? (
        children
      ) : (
        <p className="min-h-8 py-1 text-sm leading-6 break-words text-gray-800">{children || "-"}</p>
      )}
    </div>
  );
}
