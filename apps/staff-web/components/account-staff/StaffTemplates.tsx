"use client";
import React from "react";
import { Button, Card, SegmentedTabs, SpinnerBlock } from "@beaulab/ui-admin";
import { isApiSuccess } from "@beaulab/types";
import { hasPermission } from "@beaulab/auth";
import { useGlobalAlert } from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { fetchStaffOptions, staffError } from "@/lib/account-staff/api";
import { MANAGE_PERMISSIONS, STAFF_ROLES, type StaffOptions } from "@/lib/account-staff/types";
import { PermissionMatrix } from "./PermissionMatrix";

export function StaffTemplates() {
  const [options, setOptions] = React.useState<StaffOptions | null>(null);
  const [role, setRole] = React.useState(STAFF_ROLES[0].value);
  const [permissions, setPermissions] = React.useState<string[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const { showAlert } = useGlobalAlert();
  const canManage = hasPermission(getSession()?.auth, MANAGE_PERMISSIONS);
  React.useEffect(() => {
    const controller = new AbortController();
    fetchStaffOptions(controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        setOptions(value);
        setPermissions(value.templates.find((t) => t.role === STAFF_ROLES[0].value)?.permissions ?? []);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(staffError(e));
      });
    return () => controller.abort();
  }, []);
  async function save() {
    if (!options || saving) return;
    setSaving(true);
    setError(null);
    try {
      const response = await api.put<StaffOptions["templates"]>("/staffs/role-template", {
        role,
        permissions,
        version: options.templates.find((t) => t.role === role)?.version,
      });
      if (!isApiSuccess(response)) {
        setError(response.error.message);
        return;
      }
      setOptions({ ...options, templates: response.data });
      showAlert({ variant: "success", title: "기본권한 저장 완료", message: "선택한 역할의 기본권한을 저장했습니다." });
    } catch (e) {
      setError(staffError(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <Card as="section" className="min-w-0 rounded-xl p-0">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <SegmentedTabs
          variant="brand"
          size="lg"
          items={STAFF_ROLES}
          value={role}
          onValueChange={(next) => {
            setRole(next);
            setPermissions(options?.templates.find((t) => t.role === next)?.permissions ?? []);
            setError(null);
          }}
          className="w-full max-w-lg"
          tabClassName="min-w-0"
        />
        {canManage && (
          <Button size="sm" variant="brand" disabled={saving || !options} onClick={() => void save()}>
            저장
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="px-5 pb-4 text-sm text-error-500">
          {error}
        </p>
      )}
      {options ? (
        <PermissionMatrix
          catalog={options.catalog}
          value={permissions}
          onChange={setPermissions}
          disabled={!canManage || saving}
        />
      ) : (
        !error && <SpinnerBlock className="py-16" label="기본권한 불러오는 중" />
      )}
    </Card>
  );
}
