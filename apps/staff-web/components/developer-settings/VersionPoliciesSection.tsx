"use client";

import React from "react";
import { Button, DataTable, StatusValueBadge, type DataTableMeta } from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { formatKoreaDateTime } from "@/lib/common/date-time";
import { ListBoard } from "@/components/common/ListBoard";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import VersionPolicyDialog from "@/components/developer-settings/VersionPolicyDialog";
import {
  developerError,
  platformNames,
  policyChanges,
  type VersionHistory,
  type VersionPolicy,
} from "@/lib/developer-settings/versions";

export default function VersionPoliciesSection() {
  const [rows, setRows] = React.useState<VersionPolicy[]>([]);
  const [history, setHistory] = React.useState<VersionHistory[]>([]);
  const [meta, setMeta] = React.useState<DataTableMeta | null>(null);
  const [page, setPage] = React.useState(1);
  const [canUpdate, setCanUpdate] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [historyLoading, setHistoryLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const [revision, setRevision] = React.useState(0);
  const [editing, setEditing] = React.useState<{ policy: VersionPolicy; restore?: VersionHistory } | null>(null);
  React.useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await api.get<VersionPolicy[]>("/app-versions", {}, { signal: controller.signal });
        if (!response.success) throw new Error(response.error.message);
        const responseMeta = response.meta as { can_update?: boolean } | null;
        if (!controller.signal.aborted) {
          setRows(response.data);
          setCanUpdate(responseMeta?.can_update === true);
          setError(null);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(developerError(failure));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [revision]);
  React.useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      setHistoryLoading(true);
      try {
        const response = await api.get<VersionHistory[]>(
          "/app-versions/histories",
          { page },
          { signal: controller.signal },
        );
        if (!response.success) throw new Error(response.error.message);
        if (!controller.signal.aborted) {
          setHistory(response.data);
          setHistoryError(null);
          setMeta(response.meta as DataTableMeta | null);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setHistoryError(developerError(failure));
      } finally {
        if (!controller.signal.aborted) setHistoryLoading(false);
      }
    })();
    return () => controller.abort();
  }, [page, revision]);
  return (
    <>
      <ListBoard>
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-sm font-semibold text-gray-900">앱 업데이트 정책</h2>
        </div>
        {error && (
          <div className="px-5 pb-4">
            <ActionErrorBanner message={error} />
          </div>
        )}
        <DataTable
          variant="embedded"
          tableClassName="w-full table-fixed"
          hideFooterSummary
          loading={loading}
          loadingVariant="spinner"
          loadingLabel="앱 업데이트 정책 불러오는 중"
          rows={rows}
          getRowKey={(row) => row.platform}
          columns={[
            {
              key: "platform",
              header: "플랫폼",
              headerClassName: "w-32 px-5 text-left",
              cellClassName: "px-5 text-[13px] font-medium",
              render: (row) => platformNames[row.platform],
            },
            {
              key: "latest",
              header: "최신 배포 버전",
              cellClassName: "px-3 text-[13px]",
              render: (row) => row.latest_version || "미설정",
            },
            {
              key: "minimum",
              header: "최소 허용 버전",
              cellClassName: "px-3 text-[13px]",
              render: (row) => (
                <span className={row.force_update ? "text-gray-800" : "text-gray-400"}>
                  {row.minimum_version || "-"}
                  {!row.force_update && row.minimum_version ? " (미적용)" : ""}
                </span>
              ),
            },
            {
              key: "force",
              header: "강제 업데이트",
              cellClassName: "px-3 text-xs",
              render: (row) => (
                <StatusValueBadge
                  label={row.force_update ? "켜짐" : "꺼짐"}
                  color={row.force_update ? "primary" : "gray"}
                />
              ),
            },
            {
              key: "updated",
              header: "최종 수정",
              cellClassName: "px-3 text-xs text-gray-500",
              render: (row) => (
                <div>
                  <div className="whitespace-nowrap">{formatKoreaDateTime(row.updated_at)}</div>
                  {row.updated_by_name && <div className="mt-1">{row.updated_by_name}</div>}
                </div>
              ),
            },
            {
              key: "edit",
              header: "관리",
              headerClassName: "w-24 px-3 text-center",
              cellClassName: "px-3 text-center",
              render: (row) =>
                canUpdate ? (
                  <Button size="filter" variant="outline" onClick={() => setEditing({ policy: row })}>
                    수정
                  </Button>
                ) : (
                  <span className="text-xs text-gray-400">-</span>
                ),
            },
          ]}
        />
        <div className="px-5 py-4">
          <h2 className="text-sm font-semibold text-gray-900">변경 이력</h2>
        </div>
        <DataTable
          variant="embedded"
          tableClassName="w-full table-fixed"
          loading={historyLoading}
          loadingVariant="spinner"
          loadingLabel="변경 이력 불러오는 중"
          error={historyError}
          rows={history}
          getRowKey={(row) => row.id}
          meta={meta}
          onGoPage={setPage}
          emptyText="등록된 변경 이력이 없습니다."
          columns={[
            {
              key: "date",
              header: "일시",
              headerClassName: "w-44 px-5 text-left",
              cellClassName: "px-5 text-xs whitespace-nowrap text-gray-500",
              render: (row) => formatKoreaDateTime(row.created_at),
            },
            {
              key: "staff",
              header: "담당자",
              headerClassName: "w-36 px-3 text-left",
              cellClassName: "px-3 text-xs",
              render: (row) => row.staff_name,
            },
            {
              key: "platform",
              header: "플랫폼",
              headerClassName: "w-24 px-3 text-left",
              cellClassName: "px-3 text-xs",
              render: (row) => platformNames[row.platform],
            },
            {
              key: "content",
              header: "내용",
              cellClassName: "px-3 text-xs leading-5 break-all text-gray-600",
              render: (row) => (
                <div>
                  {policyChanges(row).map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                  <div className="mt-1 text-gray-800">사유: {row.reason}</div>
                </div>
              ),
            },
            ...(canUpdate
              ? [
                  {
                    key: "restore",
                    header: "관리",
                    headerClassName: "w-28 px-3 text-center",
                    cellClassName: "px-3 text-center",
                    render: (row: VersionHistory) => {
                      const current = rows.find((policy) => policy.platform === row.platform);
                      return current && row.revision < current.revision ? (
                        <Button
                          size="filter"
                          variant="outline"
                          onClick={() => setEditing({ policy: current, restore: row })}
                        >
                          설정 복구
                        </Button>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      );
                    },
                  },
                ]
              : []),
          ]}
        />
      </ListBoard>
      {editing && (
        <VersionPolicyDialog
          policy={editing.policy}
          restore={editing.restore}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setPage(1);
            setRevision((v) => v + 1);
          }}
        />
      )}
    </>
  );
}
