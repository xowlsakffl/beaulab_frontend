"use client";

import React from "react";
import { Button, DataTable, ExternalLink, StatusValueBadge } from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { ListBoard } from "@/components/common/ListBoard";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { developerError } from "@/lib/developer-settings/versions";

type Tool = { key: string; name: string; purpose: string; enabled: boolean };
export default function DeveloperToolsSection() {
  const [rows, setRows] = React.useState<Tool[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [launching, setLaunching] = React.useState<string | null>(null);
  const launchingRef = React.useRef(false);
  React.useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await api.get<Tool[]>("/developer-tools", {}, { signal: controller.signal });
        if (!response.success) throw new Error(response.error.message);
        if (!controller.signal.aborted) {
          setRows(response.data);
          setError(null);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(developerError(failure));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  async function launch(tool: Tool) {
    if (launchingRef.current) return;
    launchingRef.current = true;
    // 클릭 시 빈 탭을 확보한 뒤, 인증 증명은 주소가 아닌 POST 본문으로만 전달한다.
    const target = `beaulab-tool-${crypto.randomUUID()}`;
    const popup = window.open("about:blank", target);
    if (!popup) {
      launchingRef.current = false;
      setError("팝업이 차단되었습니다. 이 사이트의 팝업을 허용한 뒤 다시 열어 주세요.");
      return;
    }
    popup.opener = null;
    setLaunching(tool.key);
    setError(null);
    try {
      const response = await api.post<{ ticket: string; exchange_url: string }>(
        `/developer-tools/${tool.key}/launch`,
        {},
      );
      if (!response.success) throw new Error(response.error.message);
      const form = document.createElement("form");
      form.method = "POST";
      form.action = response.data.exchange_url;
      form.target = target;
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "ticket";
      input.value = response.data.ticket;
      form.append(input);
      document.body.append(form);
      try {
        form.submit();
      } finally {
        form.remove();
      }
    } catch (failure) {
      popup.close();
      setError(developerError(failure));
    } finally {
      launchingRef.current = false;
      setLaunching(null);
    }
  }

  return (
    <ListBoard>
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-900">내부 개발 도구</h2>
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
        loadingLabel="내부 개발 도구 불러오는 중"
        rows={rows}
        getRowKey={(row) => row.key}
        emptyText="사용 가능한 내부 개발 도구가 없습니다."
        columns={[
          {
            key: "name",
            header: "도구",
            headerClassName: "w-52 px-5 text-left",
            cellClassName: "px-5 text-[13px] font-medium",
            render: (row) => row.name,
          },
          {
            key: "purpose",
            header: "구분",
            cellClassName: "px-3 text-[13px] text-gray-600",
            render: (row) => row.purpose,
          },
          {
            key: "status",
            header: "상태",
            headerClassName: "w-32 px-3 text-left",
            cellClassName: "px-3 text-xs",
            render: (row) => (
              <StatusValueBadge label={row.enabled ? "사용 가능" : "비활성"} color={row.enabled ? "success" : "gray"} />
            ),
          },
          {
            key: "open",
            header: "열기",
            headerClassName: "w-32 px-3 text-center",
            cellClassName: "px-3 text-center",
            render: (row) => (
              <Button
                variant="outline"
                size="filter"
                disabled={!row.enabled || launching !== null}
                onClick={() => void launch(row)}
              >
                <ExternalLink className="size-3.5" />
                {launching === row.key ? "연결 중" : "열기"}
              </Button>
            ),
          },
        ]}
      />
    </ListBoard>
  );
}
