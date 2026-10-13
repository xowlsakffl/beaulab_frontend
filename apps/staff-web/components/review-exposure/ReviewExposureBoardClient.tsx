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
import { useExposureResource } from "@/hooks/common/useExposureResource";
import { apiErrorMessage } from "@/lib/common/exposure";
import {
  REVIEW_API,
  REVIEW_PATH,
  PLACEMENT_LABELS,
  GROUPS,
  scopeParams,
  type Group,
  type Scope,
  type Category,
  type ReviewBoard,
  type ReviewRow,
  type ReviewDetail,
} from "@/lib/review-exposure/types";
import { ReviewExposureDataTable } from "./ReviewExposureDataTable";
import { ReviewExposureFilterPanel, type ReviewFilters } from "./ReviewExposureFilterPanel";
import { ReviewExposureForm } from "./ReviewExposureForm";

const EMPTY_FILTERS = { q: "", start_date: "", end_date: "" };

export default function ReviewExposureBoardClient() {
  const params = useSearchParams();
  const categories = useExposureResource<Category[]>(`${REVIEW_API}/categories`);
  return (
    <Board
      key={`${params.get("group") ?? ""}:${params.get("slot") ?? ""}:${params.get("category_id") ?? ""}`}
      params={new URLSearchParams(params.toString())}
      categories={categories}
    />
  );
}

function Board({
  params,
  categories,
}: {
  params: URLSearchParams;
  categories: { data: Category[] | null; loading: boolean; error: string | null };
}) {
  const router = useRouter();
  const group: Group = params.get("group") === "PETIT" ? "PETIT" : "SURGERY";
  const roots =
    categories.data?.filter((item) => item.group_code === (group === "SURGERY" ? "SURGERY" : "TREATMENT")) ?? [];
  const categoryId = roots.find((item) => item.id === Number(params.get("category_id")))?.id;
  const invalidCategory = !!params.get("category_id") && categories.data !== null && categoryId === undefined;
  const scope: Scope = {
    placement: group,
    category_id: categoryId,
  };
  const ready = !invalidCategory && (!params.get("category_id") || categories.data !== null);
  const applied: ReviewFilters = {
    q: params.get("q") ?? "",
    start_date: params.get("start_date") ?? "",
    end_date: params.get("end_date") ?? "",
  };
  const [draft, setDraft] = useListFilterDraft(applied);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = new URLSearchParams({ ...scopeParams(scope), page: String(page), ...applied });
  const [busy, setBusy] = React.useState(false);
  const resource = useExposureResource<ReviewBoard>(ready ? `${REVIEW_API}/board?${query}` : null, busy ? 0 : 10000);
  const [registerOpen, setRegisterOpen] = React.useState(false);
  const [registerBusy, setRegisterBusy] = React.useState(false);
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const editing = useExposureResource<ReviewDetail>(editingId ? `${REVIEW_API}/${editingId}` : null);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<ReviewRow | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const auth = getSession()?.auth;
  const canEdit = hasPermission(auth, "beaulab.review_exposure.update");
  const canCreate = hasPermission(auth, "beaulab.review_exposure.create");
  const board = resource.data;
  const disabled = busy || resource.loading || !ready;
  const filtered = Object.values(applied).some(Boolean);
  const navigate = (updates: Record<string, string>) => {
    const next = new URLSearchParams({
      group,
      ...(scope.category_id ? { category_id: String(scope.category_id) } : {}),
      page: String(page),
      ...applied,
    });
    Object.entries(updates).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    router.push(`${REVIEW_PATH}?${next}`);
  };
  const confirm = async () => {
    if (!pending || busy) return;
    setBusy(true);
    setModalError(null);
    try {
      const row = pending;
      const result = await api.patch(`${REVIEW_API}/${row.id}/status`, {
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
      const response = await api.put(`${REVIEW_API}/order`, { ...scope, keys, revision: board.revision });
      if (!isApiSuccess(response)) setError(apiErrorMessage(response.error));
      resource.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "순서를 변경하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };
  const open = (row: ReviewRow) => {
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
    onToggle: (row: ReviewRow) => {
      setModalError(null);
      setPending(row);
    },
    onMove: (from: string, to: string, edge: "before" | "after") => {
      void move(from, to, edge);
    },
  };
  return (
    <div className="min-w-0 space-y-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {GROUPS.map((tab) => (
            <Button
              key={tab.value}
              type="button"
              variant={group === tab.value ? "brand" : "outline"}
              size="sm"
              className="h-10 min-w-[100px] px-5"
              aria-pressed={group === tab.value}
              disabled={busy}
              onClick={() => navigate({ group: tab.value, category_id: "", page: "1" })}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        {
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={!invalidCategory && categoryId === undefined ? "brand" : "outline"}
              size="sm"
              className="h-10 w-[112px] px-1"
              aria-pressed={!invalidCategory && categoryId === undefined}
              disabled={busy || categories.loading}
              onClick={() => navigate({ category_id: "", page: "1" })}
            >
              전체
            </Button>
            {categories.loading ? (
              <Spinner className="size-5 text-brand-500" />
            ) : roots.length ? (
              roots.map((category) => (
                <Button
                  key={category.id}
                  type="button"
                  variant={categoryId === category.id ? "brand" : "outline"}
                  size="sm"
                  className="h-10 w-[112px] px-1"
                  aria-pressed={categoryId === category.id}
                  disabled={busy}
                  onClick={() => navigate({ category_id: String(category.id), page: "1" })}
                >
                  {category.name}
                </Button>
              ))
            ) : (
              <p className="text-sm text-gray-500">등록된 대분류가 없습니다.</p>
            )}
          </div>
        }
      </div>
      <ListBoard>
        <ReviewExposureFilterPanel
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
                  label: `후기 등록 (${board ? `${board.count}/${board.limit}` : "-/6"})`,
                  disabled,
                  onClick: () => {
                    setEditingId(null);
                    setRegisterOpen(true);
                  },
                }
              : undefined
          }
        />
        <ActionErrorBanner
          message={
            invalidCategory
              ? "사용할 수 없는 카테고리입니다. 전체 또는 다른 카테고리를 선택해 주세요."
              : (error ?? categories.error ?? (board ? resource.error : null))
          }
        />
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
                    <ModalTitle>{PLACEMENT_LABELS[scope.placement]} 수정</ModalTitle>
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
                <ReviewExposureForm
                  key={editingId ?? "new"}
                  detail={editingId ? (editing.data ?? undefined) : undefined}
                  scope={scope}
                  readOnly={editingId !== null ? !canEdit : !canCreate}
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
        <ReviewExposureDataTable {...tableProps} active rows={board?.active ?? []} />
        <ReviewExposureDataTable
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
              {`선택한 후기를 ${pending?.status === "ACTIVE" ? "비공개" : "공개"}로 변경하시겠습니까?`}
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
