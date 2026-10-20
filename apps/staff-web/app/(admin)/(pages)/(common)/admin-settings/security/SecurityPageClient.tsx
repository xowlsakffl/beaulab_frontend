"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Button,
  DataTable,
  Mail,
  RefreshCw,
  SpinnerBlock,
  StatusValueBadge,
  Switch,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { formatKoreaDateTime } from "@/lib/common/date-time";
import { securityError, securityAuditActionLabel, type SecurityOverview } from "@/lib/account-staff/security";
import { STAFF_STATUSES } from "@/lib/account-staff/types";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { ListBoard } from "@/components/common/ListBoard";
import { StaffSecurityDialog, type StaffSecurityDialogKind } from "@/components/account-staff/StaffSecurityDialog";

export default function SecurityPageClient() {
  const [data, setData] = useState<SecurityOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [staffPage, setStaffPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [dialog, setDialog] = useState<Extract<StaffSecurityDialogKind, { kind: "policy" | "recovery" }> | null>(null);
  const { showAlert } = useGlobalAlert();
  useEffect(() => {
    const controller = new AbortController();
    setRefreshing(true);
    void (async () => {
      try {
        const response = await api.get<SecurityOverview>(
          "/security",
          { staff_page: staffPage, audit_page: auditPage },
          { signal: controller.signal },
        );
        if (!response.success) throw new Error(securityError(response));
        if (!controller.signal.aborted) {
          setData(response.data);
          setError(null);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(securityError(failure));
      } finally {
        if (!controller.signal.aborted) setRefreshing(false);
      }
    })();
    return () => controller.abort();
  }, [revision, staffPage, auditPage]);
  if (!data)
    return (
      <ListBoard>
        {error ? (
          <div className="space-y-4 p-5">
            <ActionErrorBanner message={error} />
            <Button size="filter" variant="outline" onClick={() => setRevision((value) => value + 1)}>
              <RefreshCw className="size-3.5" />
              다시 불러오기
            </Button>
          </div>
        ) : (
          <SpinnerBlock className="min-h-[40vh]" label="보안 설정 불러오는 중" />
        )}
      </ListBoard>
    );
  return (
    <ListBoard>
      {error && (
        <div className="px-5 pt-4">
          <ActionErrorBanner message={error} />
        </div>
      )}
      {data.can_manage_policy && (
        <>
          <section className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
            <h3 className="text-sm font-semibold text-gray-900">전체 직원 2단계 인증</h3>
            <Switch
              ariaLabel="전체 직원 2단계 인증"
              checked={data.enabled}
              disabled={refreshing || (!data.enabled && !data.credential)}
              onChange={(enabled) => setDialog({ kind: "policy", enabled })}
            />
            {!data.credential && (
              <p className="w-full text-xs text-gray-500">
                전체 2단계 인증을 사용하려면{" "}
                <Link href="/admin-settings/profile#two-factor" className="staff-data-link">
                  내 프로필
                </Link>
                에서 인증 앱을 등록해 주세요.
              </p>
            )}
          </section>
          <section className="border-t border-gray-200 py-5">
            <h3 className="mb-4 px-5 text-sm font-semibold text-gray-900">직원 인증 앱 등록 현황</h3>
            <DataTable
              variant="embedded"
              rows={data.staffs}
              tableClassName="w-full table-fixed"
              meta={data.staffs_meta}
              onGoPage={setStaffPage}
              refreshing={refreshing}
              getRowKey={(row) => row.id}
              emptyText="등록된 직원이 없습니다."
              columns={[
                {
                  key: "staff",
                  header: "직원",
                  headerClassName: "w-[24%] px-5 text-left",
                  cellClassName: "px-5 text-xs leading-5 break-words align-middle",
                  render: (row) => (
                    <div>
                      {row.name}
                      <span className="ml-2 text-xs text-gray-500">{row.nickname}</span>
                    </div>
                  ),
                },
                {
                  key: "email",
                  header: "이메일",
                  headerClassName: "text-left",
                  cellClassName: "px-3 text-xs leading-5 break-all align-middle",
                  render: (row) => <span className="text-xs break-all text-gray-600">{row.email || "-"}</span>,
                },
                {
                  key: "status",
                  header: "계정 상태",
                  headerClassName: "w-24 text-left",
                  cellClassName: "px-3 text-left align-middle",
                  render: (row) => (
                    <StatusValueBadge
                      label={STAFF_STATUSES.find((status) => status.value === row.status)?.label ?? row.status}
                      color={row.status === "ACTIVE" ? "success" : row.status === "SUSPENDED" ? "warning" : "error"}
                    />
                  ),
                },
                {
                  key: "count",
                  header: "인증 앱",
                  headerClassName: "w-24 text-left",
                  cellClassName: "px-3 text-left align-middle",
                  render: (row) => (
                    <StatusValueBadge
                      label={row.credential_count ? "등록 완료" : "미등록"}
                      color={row.credential_count ? "success" : "error"}
                    />
                  ),
                },
                {
                  key: "invitation",
                  header: "초대",
                  headerClassName: "w-24 text-left",
                  cellClassName: "px-3 text-xs leading-5 align-middle",
                  render: (row) => (
                    <StatusValueBadge
                      label={
                        row.invitation_status === "pending"
                          ? "수락 대기"
                          : row.invitation_status === "completed"
                            ? "완료"
                            : null
                      }
                      color={row.invitation_status === "pending" ? "warning" : "success"}
                    />
                  ),
                },
                {
                  key: "recovery",
                  header: "인증 앱 재등록",
                  headerClassName: "w-44 px-3 text-left",
                  cellClassName: "px-3 text-left align-middle",
                  render: (row) =>
                    String(row.id) !== String(getSession()?.profile.id) &&
                    row.status === "ACTIVE" &&
                    row.invitation_status !== "pending" ? (
                      <Button
                        variant="outline"
                        size="filter"
                        disabled={refreshing || !row.email}
                        onClick={() => setDialog({ kind: "recovery", id: row.id, name: row.name, email: row.email! })}
                      >
                        <Mail className="size-3.5" />
                        재등록 메일 발송
                      </Button>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    ),
                },
              ]}
            />
          </section>
          <section className="border-t border-gray-200 py-5">
            <h3 className="mb-4 px-5 text-sm font-semibold text-gray-900">보안 변경 이력</h3>
            <DataTable
              variant="embedded"
              rows={data.audits}
              tableClassName="w-full table-fixed"
              meta={data.audits_meta}
              onGoPage={setAuditPage}
              refreshing={refreshing}
              getRowKey={(row) => row.id}
              emptyText="변경 이력이 없습니다."
              columns={[
                {
                  key: "date",
                  header: "일시",
                  headerClassName: "w-44 px-5 text-left",
                  cellClassName: "px-5 text-xs leading-5 whitespace-nowrap align-middle",
                  render: (row) => formatKoreaDateTime(row.created_at),
                },
                {
                  key: "action",
                  header: "유형",
                  headerClassName: "text-left",
                  cellClassName: "px-3 text-xs leading-5 break-words align-middle",
                  render: (row) => <span className="text-xs break-words">{securityAuditActionLabel(row.action)}</span>,
                },
                {
                  key: "actor",
                  header: "담당자",
                  headerClassName: "w-[22%] px-3 text-left",
                  cellClassName: "px-3 text-xs leading-5 break-words align-middle",
                  render: (row) => <span className="text-xs">{row.actor_name || "-"}</span>,
                },
                {
                  key: "target",
                  header: "대상",
                  headerClassName: "w-[22%] px-3 text-left",
                  cellClassName: "px-3 text-xs leading-5 break-words align-middle",
                  render: (row) => <span className="text-xs">{row.target_name || "-"}</span>,
                },
              ]}
            />
          </section>
        </>
      )}
      {dialog && (
        <StaffSecurityDialog
          dialog={dialog}
          credential={data.credential}
          policy={data}
          onClose={() => setDialog(null)}
          onSaved={(notice) => {
            showAlert({
              variant: "success",
              title: dialog.kind === "recovery" ? "재등록 메일 발송" : "보안 설정 저장",
              message: notice ?? "보안 설정을 저장했습니다.",
            });
            setAuditPage(1);
            setRevision((value) => value + 1);
          }}
          onRefresh={() => setRevision((value) => value + 1)}
        />
      )}
    </ListBoard>
  );
}
