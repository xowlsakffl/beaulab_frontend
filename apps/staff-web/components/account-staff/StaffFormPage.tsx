"use client";
import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import { ApiRequestTimeoutError } from "@beaulab/api-client/web";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  Card,
  SegmentedTabs,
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
import { StaffRoleMenu } from "./StaffRoleMenu";
import { isVisibleStaffPermission } from "./permission-catalog";
import { usePageHeaderExtra } from "@/lib/common/routing/page-header-extra";

function isPermissionField(key: string) {
  return key === "role" || key === "permissions" || key.startsWith("permissions.");
}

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
  const [pendingStatus, setPendingStatus] = React.useState<string | null>(null);
  const [statusSaving, setStatusSaving] = React.useState(false);
  const [statusError, setStatusError] = React.useState<string | null>(null);
  const statusRequestRef = React.useRef(false);
  const busy = saving || statusSaving;
  const auth = getSession()?.auth;
  const canManage = hasPermission(auth, MANAGE_PERMISSIONS);
  const canSave = hasPermission(auth, id ? "beaulab.staff.update" : "beaulab.staff.create") && (!!id || canManage);
  const errorRef = React.useRef<HTMLDivElement>(null);
  const permissionErrorRef = React.useRef<HTMLParagraphElement>(null);
  const permissionError = Object.entries(errors).find(([key, message]) => isPermissionField(key) && message)?.[1];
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
    const target = error ? errorRef.current : permissionError ? permissionErrorRef.current : null;
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
    target?.focus({ preventScroll: true });
  }, [error, permissionError]);
  const change = <K extends keyof StaffForm>(key: K, value: StaffForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([field]) => field !== key && !field.startsWith(`${key}.`))),
    );
  };
  function applyRole(role: string) {
    setForm((prev) => ({
      ...prev,
      role,
      permissions: options?.templates.find((t) => t.role === role)?.permissions ?? [],
    }));
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !isPermissionField(key))));
    setPendingRole(null);
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy || pendingStatus !== null || !canSave) return;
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
        setError(
          Object.keys(fields).length
            ? (Object.entries(fields).find(([key]) => !isPermissionField(key))?.[1] ?? null)
            : response.error.message,
        );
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
  async function changeStatus() {
    if (!id || !pendingStatus || !canSave || saving || statusRequestRef.current) return;
    statusRequestRef.current = true;
    setStatusSaving(true);
    setStatusError(null);
    try {
      const response = await api.patch<StaffRow>(`/staffs/${id}/status`, {
        status: pendingStatus,
        version: form.version,
        updated_at: form.updated_at,
      });
      if (!isApiSuccess(response)) {
        const details = response.error.details as { errors?: Record<string, string[]> } | undefined;
        setStatusError(Object.values(details?.errors ?? {}).flat()[0] || response.error.message);
        return;
      }
      // 상태 변경은 작성 중인 기본정보·역할·개별 권한을 덮어쓰지 않는다.
      setForm((prev) => ({
        ...prev,
        status: response.data.status,
        version: response.data.version,
        updated_at: response.data.updated_at,
      }));
      setPendingStatus(null);
    } catch (e) {
      setStatusError(
        e instanceof ApiRequestTimeoutError
          ? "변경 결과를 확인하지 못했습니다. 새로고침 후 계정 상태를 확인해 주세요."
          : staffError(e),
      );
    } finally {
      statusRequestRef.current = false;
      setStatusSaving(false);
    }
  }
  const headerActions = React.useMemo(
    () => (
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => router.push(returnTo)}>
          취소
        </Button>
        {canSave && (
          <Button
            type="submit"
            form="staff-form"
            size="sm"
            variant="brand"
            disabled={busy || pendingStatus !== null || !options || !!loadError}
          >
            {saving ? "저장 중..." : id ? "저장" : "등록"}
          </Button>
        )}
      </div>
    ),
    [id, saving, busy, pendingStatus, router, returnTo, canSave, options, loadError],
  );
  usePageHeaderExtra(headerActions);
  if (loadError) return <LoadErrorState title="직원 정보를 불러오지 못했습니다." message={loadError} />;
  if (!options) return <SpinnerBlock className="py-20" label="직원 정보 불러오는 중" />;
  const visibleCatalog = options.catalog.filter(isVisibleStaffPermission);
  const selectedPermissionCount = visibleCatalog.filter((item) => form.permissions.includes(item.name)).length;
  const fields = [
    ["name", "이름", true],
    ["nickname", "직원 ID", !id],
    ["password", id ? "새 비밀번호" : "비밀번호", !id],
    ["password_confirmation", "비밀번호 확인", !id],
    ["phone", "전화번호", true],
    ["email", "이메일", false],
    ["department", "부서", false],
    ["job_title", "직급", false],
  ] as const;
  return (
    <form id="staff-form" autoComplete="off" onSubmit={(event) => void save(event)} className="min-w-0 space-y-4">
      {error && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="text-sm text-error-500">
          {error}
        </div>
      )}
      <Card as="section" className="min-w-0 rounded-xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-sm font-bold text-gray-900">기본정보</h2>
          {id && (
            <AllowStatusActionButtons
              currentStatus={form.status}
              options={STAFF_STATUSES}
              onChange={(status) => {
                setStatusError(null);
                setPendingStatus(status);
              }}
              disabled={!canSave || busy}
            />
          )}
        </div>
        <div className="grid min-w-0 grid-cols-4 gap-x-6 gap-y-3">
          {fields.map(([key, label, required]) => (
            <div key={key} className="grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-3">
              <Label
                htmlFor={key === "nickname" && id ? undefined : `staff-${key}`}
                className="mb-0 pt-1.5 text-xs font-semibold text-gray-500"
              >
                <span id={`staff-${key}-label`}>{label}</span>
                {required && <span className="ml-0.5 text-brand-500">*</span>}
              </Label>
              <div className="min-w-0">
                {key === "nickname" && id ? (
                  <p
                    id="staff-nickname"
                    aria-labelledby="staff-nickname-label"
                    className="flex min-h-8 items-center text-[13px] leading-5 break-all text-gray-800"
                  >
                    {form.nickname}
                  </p>
                ) : (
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
                    placeholder={id && key.startsWith("password") ? "변경 시 입력" : undefined}
                    value={form[key]}
                    disabled={!canSave || busy}
                    maxLength={key.startsWith("password") ? 72 : 100}
                    error={!!errors[key]}
                    hint={errors[key]}
                    onChange={(e) => change(key, e.target.value)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card as="section" className="min-w-0 rounded-xl p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            <h2 className="text-sm font-bold text-gray-900">{id ? "역할 및 권한" : "역할 선택"}</h2>
            {id && (
              <>
                <span className="border-l border-gray-200 pl-3 text-xs font-medium text-gray-700">
                  현재 역할: {STAFF_ROLES.find((role) => role.value === form.role)?.label ?? "-"}
                </span>
                <span className="text-xs text-gray-500">
                  전체 {visibleCatalog.length}개 중 {selectedPermissionCount}개 부여
                </span>
              </>
            )}
            {permissionError && (
              <p ref={permissionErrorRef} tabIndex={-1} role="alert" className="text-xs break-words text-error-500">
                {permissionError}
              </p>
            )}
          </div>
          {!!id && canManage && (
            <StaffRoleMenu value={form.role} disabled={!canSave || busy} onSelect={setPendingRole} />
          )}
        </div>
        {!id && (
          <div role="group" aria-label="역할 선택" className="px-5 pb-5">
            <SegmentedTabs
              variant="brand"
              size="lg"
              items={STAFF_ROLES.map((role) => ({ ...role, disabled: !canSave || !canManage || busy }))}
              value={form.role}
              onValueChange={applyRole}
              className="w-full max-w-lg"
              tabClassName="min-w-0"
            />
          </div>
        )}
        {id && (
          <>
            {originalRole !== form.role && (
              <p className="px-5 pb-4 text-xs text-gray-500">역할 변경을 저장한 후 개인별 권한을 조정할 수 있습니다.</p>
            )}
            <PermissionMatrix
              catalog={options.catalog}
              value={form.permissions}
              onChange={(v) => change("permissions", v)}
              disabled={!canManage || !canSave || busy || originalRole !== form.role}
            />
          </>
        )}
      </Card>
      <Modal
        isOpen={pendingStatus !== null}
        onClose={() => {
          if (!statusRequestRef.current) setPendingStatus(null);
        }}
        className="max-w-md"
        aria-label="직원 상태 변경"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>직원 상태 변경</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm text-gray-700">
              {form.nickname} 계정을 {STAFF_STATUSES.find((status) => status.value === pendingStatus)?.label}
              {" 상태로 변경하시겠습니까?"}
            </p>
            {statusError && (
              <p role="alert" className="mt-1.5 text-xs text-error-500">
                {statusError}
              </p>
            )}
          </ModalBody>
          <ModalFooter>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={statusSaving}
              onClick={() => setPendingStatus(null)}
            >
              취소
            </Button>
            <Button type="button" size="sm" variant="brand" disabled={statusSaving} onClick={() => void changeStatus()}>
              {statusSaving ? "변경 중..." : "변경"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
      <Modal isOpen={pendingRole !== null} onClose={() => setPendingRole(null)} className="max-w-md">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>역할 변경</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm text-gray-700">
              역할을 {STAFF_ROLES.find((r) => r.value === pendingRole)?.label}로 변경하고, 개별 권한을 해당 역할의
              기본권한으로 초기화하시겠습니까?
            </p>
          </ModalBody>
          <ModalFooter>
            <Button type="button" size="sm" variant="outline" onClick={() => setPendingRole(null)}>
              취소
            </Button>
            <Button type="button" size="sm" variant="brand" onClick={() => pendingRole && applyRole(pendingRole)}>
              변경
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </form>
  );
}
