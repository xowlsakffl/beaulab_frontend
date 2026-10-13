"use client";
import { useListFilterDraft } from "@/hooks/common/useListFilterDraft";

import { ListBoard } from "@/components/common/ListBoard";
import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import { isApiSuccess } from "@beaulab/types";
import { Button, Modal, ModalBody, ModalFooter, ModalHeader, ModalPanel, ModalTitle, Spinner } from "@beaulab/ui-admin";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { getSession } from "@/lib/common/auth/session";
import { api } from "@/lib/common/api";
import { useBannerResource } from "@/hooks/banner-exposure/useBannerResource";
import {
  apiErrorMessage,
  BANNER_API,
  BANNER_PATH,
  OTHER_BANNER_PATH,
  MAIN_PLACEMENTS,
  OTHER_PLACEMENTS,
  EMPTY_FILTERS,
  PLACEMENTS,
  type BannerBoard,
  type BannerFilters,
  type BannerRow,
  type BannerDetail,
} from "@/lib/banner-exposure/types";
import { BannerDataTable } from "./BannerDataTable";
import { BannerFilterPanel } from "./BannerFilterPanel";
import { BannerForm } from "./BannerFormClient";

export default function BannerBoardClient({ area = "main" }: { area?: "main" | "other" }) {
  const params = useSearchParams();
  return (
    <Board
      key={`${area}:${params.get("placement") ?? ""}:${params.get("edit") ?? ""}:${params.get("create") ?? ""}`}
      area={area}
      params={new URLSearchParams(params.toString())}
    />
  );
}

function Board({ params, area }: { params: URLSearchParams; area: "main" | "other" }) {
  const router = useRouter();
  const tabs = area === "other" ? OTHER_PLACEMENTS : MAIN_PLACEMENTS;
  const path = area === "other" ? OTHER_BANNER_PATH : BANNER_PATH;
  const placement = tabs.find((tab) => tab.value === params.get("placement"))?.value ?? tabs[0].value;
  const placementLabel = PLACEMENTS.find((tab) => tab.value === placement)?.label;
  const applied: BannerFilters = {
    q: params.get("q") ?? "",
    connection_type: params.get("connection_type") ?? "",
    start_date: params.get("start_date") ?? "",
    end_date: params.get("end_date") ?? "",
  };
  const [draft, setDraft] = useListFilterDraft(applied);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = new URLSearchParams({ placement, page: String(page), ...applied });
  const [busy, setBusy] = React.useState(false);
  const resource = useBannerResource<BannerBoard>(`${BANNER_API}/board?${query}`, busy ? 0 : 10000);
  const initialId =
    /^[1-9]\d*$/.test(params.get("edit") ?? "") && Number.isSafeInteger(Number(params.get("edit")))
      ? Number(params.get("edit"))
      : null;
  const [registerOpen, setRegisterOpen] = React.useState(initialId !== null || params.get("create") === "1");
  const [registerBusy, setRegisterBusy] = React.useState(false);
  const [editingId, setEditingId] = React.useState<number | null>(initialId);
  const editing = useBannerResource<BannerDetail>(editingId ? `${BANNER_API}/${editingId}` : null);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<BannerRow | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const auth = getSession()?.auth;
  const canEdit = hasPermission(auth, "beaulab.banner_exposure.update");
  const canCreate = hasPermission(auth, "beaulab.banner_exposure.create");
  const board = resource.data;
  const disabled = busy || resource.loading;
  const filtered = Object.values(applied).some(Boolean);
  const navigate = (updates: Record<string, string>) => {
    const next = new URLSearchParams(query);
    Object.entries(updates).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    router.push(`${path}?${next}`);
  };
  const confirm = async () => {
    if (!pending || busy) return;
    setBusy(true);
    setModalError(null);
    try {
      const row = pending;
      const result = await api.patch(`${BANNER_API}/${row.id}/status`, {
        status: row.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
        expected_updated_at: row.updated_at,
      });
      if (!isApiSuccess(result)) {
        setModalError(apiErrorMessage(result.error));
        return;
      }
      setPending(null);
      resource.refresh();
    } catch (e) {
      setModalError(e instanceof Error ? e.message : "변경하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };
  const move = async (from: string, to: string, edge: "before" | "after" = "before") => {
    if (!board || disabled || filtered || from === to || !canEdit) return;
    const keys = [...board.active_keys];
    const index = keys.indexOf(from),
      target = keys.indexOf(to);
    if (index < 0 || target < 0) return;
    keys.splice(index, 1);
    keys.splice(keys.indexOf(to) + (edge === "after" ? 1 : 0), 0, from);
    if (keys.every((key, i) => key === board.active_keys[i])) return;
    setBusy(true);
    setError(null);
    try {
      const response = await api.put(`${BANNER_API}/order`, { placement, keys, revision: board.revision });
      if (!isApiSuccess(response)) setError(apiErrorMessage(response.error));
      resource.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "순서를 변경하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };
  const open = (row: BannerRow) => {
    if (row.connection_type === "AD") return;
    editing.refresh();
    setEditingId(row.id);
    setRegisterOpen(true);
  };
  const tableProps = {
    keys: board?.active_keys ?? [],
    loading: resource.loading && !board,
    error: board ? null : resource.error,
    disabled,
    canEdit,
    canReorder: canEdit && !filtered,
    onOpen: open,
    onToggle: (row: BannerRow) => {
      setModalError(null);
      setPending(row);
    },
    onMove: (from: string, to: string, edge: "before" | "after") => {
      void move(from, to, edge);
    },
  };
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => (
          <Button
            key={tab.value}
            type="button"
            variant={placement === tab.value ? "brand" : "outline"}
            size="sm"
            className="h-10 min-w-[88px] px-5"
            aria-pressed={placement === tab.value}
            disabled={busy}
            onClick={() => navigate({ placement: tab.value, page: "1" })}
          >
            {tab.label}
          </Button>
        ))}
      </div>
      <ListBoard>
        <BannerFilterPanel
          filters={draft}
          onChange={(next) => {
            setDraft(next);
            if (next.q === draft.q && JSON.stringify({ ...next, q: applied.q }) !== JSON.stringify(applied)) {
              navigate({ ...next, q: applied.q, page: "1" });
            }
          }}
          onSearch={() => navigate({ ...draft, q: draft.q.trim(), page: "1" })}
          onReset={() => {
            setDraft(EMPTY_FILTERS);
            navigate({ ...EMPTY_FILTERS, page: "1" });
          }}
          registration={
            canCreate
              ? {
                  label: `${placementLabel} 등록 (${board ? `${board.count}/${board.limit}` : "-/6"})`,
                  disabled,
                  onClick: () => {
                    setEditingId(null);
                    setRegisterOpen(true);
                  },
                }
              : undefined
          }
        />
        <ActionErrorBanner message={error ?? (board ? resource.error : null)} />
        {registerOpen ? (
          <Modal
            isOpen
            onClose={() => {
              if (!registerBusy) setRegisterOpen(false);
            }}
            className="max-w-2xl"
          >
            <ModalPanel className="flex max-h-[calc(100dvh-2rem)] flex-col">
              {editingId && (editing.loading || editing.error || !editing.data) ? (
                <>
                  <ModalHeader>
                    <ModalTitle>{placementLabel} 수정</ModalTitle>
                  </ModalHeader>
                  <ModalBody>
                    {editing.loading ? (
                      <div className="flex justify-center py-10">
                        <Spinner className="size-8 text-brand-500" />
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <ActionErrorBanner message={editing.error ?? "상세 정보를 불러오지 못했습니다."} />
                        <Button type="button" variant="outline" onClick={editing.refresh}>
                          다시 시도
                        </Button>
                      </div>
                    )}
                  </ModalBody>
                </>
              ) : (
                <BannerForm
                  key={editingId ?? "new"}
                  detail={editing.data ?? undefined}
                  placement={placement}
                  readOnly={editingId !== null ? !canEdit : !canCreate}
                  returnTo={path}
                  onClose={() => setRegisterOpen(false)}
                  onBusyChange={setRegisterBusy}
                  onSaved={() => {
                    setRegisterOpen(false);
                    resource.refresh();
                  }}
                />
              )}
            </ModalPanel>
          </Modal>
        ) : null}
        <BannerDataTable {...tableProps} active rows={board?.active ?? []} />
        <BannerDataTable
          {...tableProps}
          active={false}
          canReorder={false}
          rows={board?.inactive.items ?? []}
          meta={board?.inactive.meta}
          onPage={(value) => navigate({ page: String(value) })}
        />
      </ListBoard>
      <Modal
        isOpen={pending !== null}
        onClose={() => {
          if (!busy) setPending(null);
        }}
        className="max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>공개여부 변경</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm text-gray-700">
              {`선택한 배너를 ${pending?.status === "ACTIVE" ? "비공개" : "공개"}로 변경하시겠습니까?`}
            </p>
            <div className="mt-4">
              <ActionErrorBanner message={modalError} />
            </div>
          </ModalBody>
          <ModalFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setPending(null)}>
              취소
            </Button>
            <Button type="button" variant="brand" disabled={busy} onClick={() => void confirm()}>
              {busy ? "처리 중..." : "확인"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </div>
  );
}
