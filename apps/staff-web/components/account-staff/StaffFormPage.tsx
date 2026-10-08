"use client";
import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  Card,
  SpinnerBlock,
  InputField,
  Label,
  Modal,
  ModalPanel,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { fetchStaffOptions, staffError } from "@/lib/account-staff/api";
import {
  STAFF_ROLES,
  STAFF_STATUSES,
  MANAGE_PERMISSIONS,
  staffReturnTo,
  type StaffOptions,
  type StaffRow,
} from "@/lib/account-staff/types";
import {
  EMPTY_STAFF_FORM,
  staffFormFromRow,
  staffPayload,
  validateStaffForm,
  type StaffForm,
} from "@/lib/account-staff/form";
import { AllowStatusActionButtons } from "@/components/common/AllowStatusControls";
import { LoadErrorState } from "@/components/common/LoadErrorState";
import { PermissionMatrix } from "./PermissionMatrix";
import { usePageHeaderExtra } from "@/lib/common/routing/page-header-extra";

export function StaffFormPage({ id }: { id?: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const { showAlert } = useGlobalAlert();
  const returnTo = staffReturnTo(params.get("returnTo"));
  const [form, setForm] = React.useState<StaffForm>(EMPTY_STAFF_FORM);
  const [options, setOptions] = React.useState<StaffOptions | null>(null);
  const [originalRole, setOriginalRole] = React.useState<string | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [pendingRole, setPendingRole] = React.useState<string | null>(null);
  const auth = getSession()?.auth;
  const canManage = hasPermission(auth, MANAGE_PERMISSIONS);
  const canSave = hasPermission(auth, id ? "beaulab.staff.update" : "beaulab.staff.create") && (!!id || canManage);
  const errorRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const [nextOptions, response] = await Promise.all([
          fetchStaffOptions(controller.signal),
          id ? api.get<StaffRow>(`/staffs/${id}`, {}, { signal: controller.signal }) : Promise.resolve(null),
        ]);
        if (controller.signal.aborted) return;
        if (response && !isApiSuccess(response)) throw new Error(response.error.message);
        setOptions(nextOptions);
        if (response && isApiSuccess(response)) {
          setForm(staffFormFromRow(response.data));
          setOriginalRole(response.data.role);
        } else
          setForm({
            ...EMPTY_STAFF_FORM,
            permissions: nextOptions.templates.find((t) => t.role === EMPTY_STAFF_FORM.role)?.permissions ?? [],
          });
      } catch (e) {
        if (!controller.signal.aborted) setLoadError(staffError(e));
      }
    }
    void load();
    return () => controller.abort();
  }, [id]);
  React.useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      errorRef.current?.focus();
    }
  }, [error]);
  const change = <K extends keyof StaffForm>(key: K, value: StaffForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };
  function applyRole(role: string) {
    setForm((prev) => ({
      ...prev,
      role,
      permissions: options?.templates.find((t) => t.role === role)?.permissions ?? [],
    }));
    setPendingRole(null);
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !canSave) return;
    const validation = validateStaffForm(form, !!id);
    setErrors(validation);
    if (Object.keys(validation).length) {
      document.getElementById(`staff-${Object.keys(validation)[0]}`)?.focus();
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = staffPayload(form, !!id, canManage);
      const response = id
        ? await api.put<StaffRow>(`/staffs/${id}`, payload)
        : await api.post<StaffRow>("/staffs", payload);
      if (!isApiSuccess(response)) {
        const details = response.error.details as { errors?: Record<string, string[]> } | undefined;
        const fields = Object.fromEntries(Object.entries(details?.errors ?? {}).map(([key, value]) => [key, value[0]]));
        setErrors(fields);
        setError(Object.values(fields)[0] || response.error.message);
        return;
      }
      showAlert({
        variant: "success",
        title: id ? "직원 수정 완료" : "직원 등록 완료",
        message: "직원 정보를 저장했습니다.",
      });
      const target = new URL(returnTo, window.location.origin);
      target.searchParams.set("highlight", String(response.data.id));
      router.push(`${target.pathname}${target.search}`);
    } catch (e) {
      setError(staffError(e));
    } finally {
      setSaving(false);
    }
  }
  const headerActions = React.useMemo(
    () => (
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => router.push(returnTo)}>
          취소
        </Button>
        {canSave && (
          <Button
            type="submit"
            form="staff-form"
            size="sm"
            variant="brand"
            disabled={saving || !options || !!loadError}
          >
            {saving ? "저장 중..." : id ? "저장" : "등록"}
          </Button>
        )}
      </div>
    ),
    [id, saving, router, returnTo, canSave, options, loadError],
  );
  usePageHeaderExtra(headerActions);
  if (loadError) return <LoadErrorState title="직원 정보를 불러오지 못했습니다." message={loadError} />;
  if (!options) return <SpinnerBlock className="py-20" label="직원 정보 불러오는 중" />;
  const fields = [
    ["name", "이름", true],
    ["nickname", "직원 ID", true],
    ["password", id ? "새 비밀번호" : "비밀번호", !id],
    ["password_confirmation", "비밀번호 확인", !id],
    ["phone", "전화번호", true],
    ["email", "이메일", false],
    ["department", "부서", false],
    ["job_title", "직급", false],
  ] as const;
  return (
    <form id="staff-form" autoComplete="off" onSubmit={(event) => void save(event)} className="min-w-0 space-y-6">
      {error && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="text-sm text-error-500">
          {error}
        </div>
      )}
      <Card as="section" className="min-w-0 space-y-5 rounded-xl p-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-gray-900">기본정보</h2>
          {id && (
            <AllowStatusActionButtons
              currentStatus={form.status}
              options={STAFF_STATUSES}
              onChange={(v) => change("status", v)}
              disabled={!canSave || saving}
            />
          )}
        </div>
        <div className="grid min-w-0 grid-cols-4 gap-x-6 gap-y-5">
          {fields.map(([key, label, required]) => (
            <div key={key} className="flex min-w-0 flex-col gap-2">
              <Label htmlFor={`staff-${key}`} className="mb-0 text-xs font-semibold text-gray-500">
                {label}
                {required && <span className="ml-0.5 text-brand-500">*</span>}
              </Label>
              <div className="min-w-0">
                <InputField
                  id={`staff-${key}`}
                  name={key}
                  type={
                    key.startsWith("password")
                      ? "password"
                      : key === "email"
                        ? "email"
                        : key === "phone"
                          ? "tel"
                          : "text"
                  }
                  autoComplete={key.startsWith("password") ? "new-password" : "off"}
                  value={form[key]}
                  readOnly={key === "nickname" && !!id}
                  disabled={!canSave || saving}
                  maxLength={key.startsWith("password") ? 72 : 100}
                  error={!!errors[key]}
                  hint={errors[key]}
                  onChange={(e) => change(key, e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card as="section" className="min-w-0 space-y-5 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-gray-900">{id ? "역할 및 권한" : "역할 선택"}</h2>
          {id && canManage && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => setPendingRole(form.role)}
            >
              기본권한 불러오기
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STAFF_ROLES.map((role) => (
            <Button
              key={role.value}
              type="button"
              variant={form.role === role.value ? "brand" : "outline"}
              size="sm"
              className="h-10 min-w-[100px] px-5"
              aria-pressed={form.role === role.value}
              disabled={!canSave || !canManage || saving}
              onClick={() => {
                if (role.value === form.role) return;
                if (id) setPendingRole(role.value);
                else applyRole(role.value);
              }}
            >
              {role.label}
            </Button>
          ))}
        </div>
        {id && (
          <>
            <div className="text-right text-xs text-gray-500">
              전체 {options.catalog.length}개 중 {form.permissions.length}개 부여
            </div>
            {originalRole !== form.role && (
              <p className="text-xs text-gray-500">역할 변경을 저장한 후 개인별 권한을 조정할 수 있습니다.</p>
            )}
            <PermissionMatrix
              catalog={options.catalog}
              value={form.permissions}
              onChange={(v) => change("permissions", v)}
              disabled={!canManage || !canSave || saving || originalRole !== form.role}
            />
          </>
        )}
      </Card>
      <Modal isOpen={pendingRole !== null} onClose={() => setPendingRole(null)} className="max-w-md">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>기본권한 적용</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm text-gray-700">
              개별 설정을 {STAFF_ROLES.find((r) => r.value === pendingRole)?.label} 기본권한으로 초기화하시겠습니까?
            </p>
          </ModalBody>
          <ModalFooter>
            <Button type="button" variant="outline" onClick={() => setPendingRole(null)}>
              취소
            </Button>
            <Button type="button" variant="brand" onClick={() => pendingRole && applyRole(pendingRole)}>
              적용
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </form>
  );
}
