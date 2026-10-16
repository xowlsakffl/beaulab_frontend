"use client";
import { useImmediateListFilters } from "@/hooks/common/useImmediateListFilters";
import { cycleTableSort } from "@/lib/common/sort";
import { ListBoard } from "@/components/common/ListBoard";
import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  DataTable,
  DataTableSortHeader,
  StatusValueBadge,
  SegmentedTabs,
  Modal,
  ModalPanel,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  useGlobalAlert,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { DeleteIconButton } from "@beaulab/ui-admin";
import { getSession } from "@/lib/common/auth/session";
import { api } from "@/lib/common/api";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { fetchStaffRows, staffError } from "@/lib/account-staff/api";
import {
  DEFAULT_QUERY,
  parseStaffQuery,
  staffQueryString,
  staffDate,
  STAFF_BASE,
  STAFF_ROLES,
  STAFF_STATUSES,
  MANAGE_PERMISSIONS,
  type StaffRow,
} from "@/lib/account-staff/types";
import { StaffFilters } from "./StaffFilters";
import { StaffTemplates } from "./StaffTemplates";

export function StaffList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { showAlert } = useGlobalAlert();
  const [query, setQuery] = React.useState(() => parseStaffQuery(new URLSearchParams(params.toString())));
  const [draft, setDraft] = React.useState(query);
  useImmediateListFilters(
    {
      roles: draft.roles,
      statuses: draft.statuses,
      date_field: draft.date_field,
      date_from: draft.date_from,
      date_to: draft.date_to,
    },
    {
      roles: query.roles,
      statuses: query.statuses,
      date_field: query.date_field,
      date_from: query.date_from,
      date_to: query.date_to,
    },
    (next) => setQuery((current) => ({ ...current, ...next, page: 1 })),
  );
  const [tab, setTab] = React.useState(params.get("tab") === "roles" ? "roles" : "list");
  const [deleting, setDeleting] = React.useState<StaffRow | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const auth = getSession()?.auth;
  const canCreate = hasPermission(auth, "beaulab.staff.create") && hasPermission(auth, MANAGE_PERMISSIONS);
  const canDelete = hasPermission(auth, "beaulab.staff.delete");
  const { rows, meta, error, loading, refreshing, fetchList } = useListData({
    cacheNamespace: "staffs",
    query,
    fetchRows: fetchStaffRows,
    errorMessage: "직원 목록을 불러오지 못했습니다.",
    enabled: tab === "list",
  });
  const queryString = staffQueryString(query) + (tab === "roles" ? "&tab=roles" : "");
  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams: params,
    onNavigate: (next) => {
      const parsed = parseStaffQuery(next);
      setQuery(parsed);
      setDraft(parsed);
      setTab(next.get("tab") === "roles" ? "roles" : "list");
    },
  });
  const returnTo = `${STAFF_BASE}?${queryString}`;
  const sort = (field: string) =>
    setQuery((current) => {
      const fallback = { field: "created_at", direction: "desc" as const, enabled: false };
      const next = cycleTableSort(
        { field: current.sort ?? fallback.field, direction: current.direction, enabled: Boolean(current.sort) },
        field,
        fallback,
      );
      return { ...current, page: 1, sort: next.enabled ? next.field : undefined, direction: next.direction };
    });
  const columns: DataTableColumn<StaffRow>[] = [
    ...(
      [
        ["id", "ID"],
        ["nickname", "직원 ID"],
        ["name", "직원명"],
        ["department", "부서"],
        ["job_title", "직급"],
        ["role", "역할"],
        ["phone", "전화번호"],
        ["email", "이메일"],
        ["status", "계정상태"],
        ["created_at", "등록일"],
        ["updated_at", "최근 수정일"],
      ] as const
    ).map(([key, label]) => ({
      key,
      headerClassName: "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600 whitespace-nowrap",
      cellClassName: "px-3 py-4 text-start align-middle",
      header: ["id", "name", "created_at", "updated_at"].includes(key) ? (
        <DataTableSortHeader
          label={label}
          active={query.sort === key}
          direction={query.direction}
          onClick={() => sort(key)}
        />
      ) : (
        label
      ),
      render: (row: StaffRow) => {
        if (key === "role") return STAFF_ROLES.find((r) => r.value === row.role)?.label ?? "-";
        if (key === "status")
          return (
            <StatusValueBadge
              label={STAFF_STATUSES.find((s) => s.value === row.status)?.label ?? row.status}
              color={row.status === "ACTIVE" ? "success" : row.status === "SUSPENDED" ? "warning" : "error"}
            />
          );
        if (key === "created_at" || key === "updated_at")
          return <span className="whitespace-nowrap">{staffDate(row[key])}</span>;
        if (key === "email")
          return (
            <div className="space-y-1 break-all">
              <span>{row.email || "-"}</span>
              {row.invitation_status === "pending" && (
                <p
                  className={
                    row.invitation_delivery_status === "failed" ? "text-xs text-error-500" : "text-xs text-gray-500"
                  }
                >
                  {row.invitation_delivery_status === "failed" ? "초대 메일 발송 실패" : "초대 수락 대기"}
                </p>
              )}
            </div>
          );
        return <span className="break-words">{row[key] || "-"}</span>;
      },
    })),
    {
      key: "manage",
      header: "관리",
      headerClassName: "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600",
      cellClassName: "px-3 py-4 text-start align-middle",
      render: (row) =>
        canDelete && (
          <DeleteIconButton
            type="button"
            aria-label={`${row.name} 삭제`}
            title="직원 삭제"
            onClick={(event) => {
              event.stopPropagation();
              setDeleting(row);
              setDeleteError(null);
            }}
          />
        ),
    },
  ];
  async function remove() {
    if (!deleting || busy) return;
    setBusy(true);
    setDeleteError(null);
    try {
      const response = await api.delete(`/staffs/${deleting.id}`);
      if (!isApiSuccess(response)) {
        setDeleteError(response.error.message);
        return;
      }
      setDeleting(null);
      showAlert({ variant: "success", title: "직원 삭제 완료", message: "직원 계정을 삭제했습니다." });
      await fetchList(true);
    } catch (e) {
      setDeleteError(staffError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0 space-y-4">
      <SegmentedTabs
        variant="brand"
        size="lg"
        className="w-[360px] max-w-full"
        value={tab}
        onValueChange={setTab}
        items={[
          { value: "list", label: "직원 목록" },
          { value: "roles", label: "역할별 기본권한 설정" },
        ]}
      />
      {tab === "roles" ? (
        <StaffTemplates />
      ) : (
        <>
          <ListBoard>
            <StaffFilters
              value={draft}
              onChange={setDraft}
              onSearch={() => setQuery((current) => ({ ...current, search: draft.search.trim(), page: 1 }))}
              onReset={() => {
                setQuery(DEFAULT_QUERY);
                setDraft(DEFAULT_QUERY);
              }}
              onCreate={
                canCreate
                  ? () => router.push(`${STAFF_BASE}/create?returnTo=${encodeURIComponent(returnTo)}`)
                  : undefined
              }
            />
            <DataTable
              columns={columns}
              rows={rows}
              getRowKey={(row) => row.id}
              tableClassName="w-full min-w-[1280px]"
              loading={loading}
              refreshing={refreshing}
              loadingVariant="spinner"
              error={error}
              meta={meta}
              onGoPage={(page) => setQuery({ ...query, page })}
              onRowClick={(row) => router.push(`${STAFF_BASE}/${row.id}/edit?returnTo=${encodeURIComponent(returnTo)}`)}
              getRowClassName={(row) => (String(row.id) === params.get("highlight") ? "bg-brand-50" : undefined)}
              emptyText="조건에 맞는 직원이 없습니다."
            />
          </ListBoard>
        </>
      )}
      <Modal
        isOpen={!!deleting}
        onClose={() => {
          if (!busy) setDeleting(null);
        }}
        className="max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>직원 삭제</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm text-gray-700">{deleting?.name} 직원 계정을 삭제하시겠습니까?</p>
            {deleteError && (
              <p role="alert" className="mt-3 text-sm text-error-500">
                {deleteError}
              </p>
            )}
          </ModalBody>
          <ModalFooter>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setDeleting(null)}>
              취소
            </Button>
            <Button size="sm" variant="brand" disabled={busy} onClick={() => void remove()}>
              삭제
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </div>
  );
}
