"use client";

import { ListBoard } from "@/components/common/ListBoard";
import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { isApiSuccess } from "@beaulab/types";
import {
  useGlobalAlert,
  Button,
  Modal,
  ModalPanel,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
} from "@beaulab/ui-admin";

import { HospitalChatbotQnaFilters } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaFilters";
import { HospitalChatbotQnaModal } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaModal";
import { HospitalChatbotQnaTable } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaTable";
import { HospitalChatbotQnaRootFilter } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaRootFilter";
import { useListData } from "@/hooks/common/useListData";
import { useHospitalChatbotPermissions } from "@/hooks/hospital-chatbot/useHospitalChatbotPermissions";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { api } from "@/lib/common/api";
import type { QnaMove } from "@/lib/hospital-chatbot/qna-drag";
import {
  DEFAULT_HOSPITAL_CHATBOT_QNA_FORM,
  buildHospitalChatbotQnaPayload,
  buildHospitalChatbotQnaQuery,
  buildHospitalChatbotQnaQueryString,
  nextHospitalChatbotQnaSort,
  normalizeHospitalChatbotQna,
  parseHospitalChatbotQnaTableState,
  qnaRowToForm,
  qnaValidationMessage,
  validateHospitalChatbotQnaForm,
  type HospitalChatbotQnaTreeItem,
  type HospitalChatbotQnaApiItem,
  type HospitalChatbotQnaForm,
  type HospitalChatbotQnaRow,
  type HospitalChatbotQnaSortField,
  type HospitalChatbotQnaSortState,
} from "@/lib/hospital-chatbot/qna";

export default function HospitalChatbotQnasPageClient() {
  const { canCreateQna, canUpdateQna, canDeleteQna } = useHospitalChatbotPermissions();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { showAlert } = useGlobalAlert();
  const [initialState] = React.useState(() =>
    parseHospitalChatbotQnaTableState(new URLSearchParams(searchParams.toString())),
  );
  const [searchInput, setSearchInput] = React.useState(initialState.q);
  const [rootId, setRootId] = React.useState(initialState.rootId);
  const [parentOptions, setParentOptions] = React.useState<HospitalChatbotQnaTreeItem[]>([]);
  const [treeError, setTreeError] = React.useState<string | null>(null);
  const [treeLoading, setTreeLoading] = React.useState(true);
  const treeController = React.useRef<AbortController | null>(null);
  const [statusInput, setStatusInput] = React.useState(initialState.status);
  const [appliedFilters, setAppliedFilters] = React.useState({
    q: initialState.q,
    status: initialState.status,
  });
  const [sortState, setSortState] = React.useState<HospitalChatbotQnaSortState>(initialState.sortState);
  const [moving, setMoving] = React.useState(false);
  const moveLock = React.useRef(false);
  const [mode, setMode] = React.useState<"create" | "edit" | null>(null);
  const [selectedRow, setSelectedRow] = React.useState<HospitalChatbotQnaRow | null>(null);
  const [form, setForm] = React.useState<HospitalChatbotQnaForm>(DEFAULT_HOSPITAL_CHATBOT_QNA_FORM);
  const [mutationError, setMutationError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteRow, setDeleteRow] = React.useState<HospitalChatbotQnaRow | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [highlightedRowId, setHighlightedRowId] = React.useState<number | null>(null);

  const query = React.useMemo(
    () => buildHospitalChatbotQnaQuery({ ...appliedFilters, rootId, sortState, page: 1 }),
    [appliedFilters, rootId, sortState],
  );
  const queryString = React.useMemo(() => buildHospitalChatbotQnaQueryString(query), [query]);

  const fetchRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<HospitalChatbotQnaApiItem[]>(
      "/hospital-chatbot/qnas",
      { ...nextQuery, all: 1 },
      {
        signal,
        latestKey: "hospital-chatbot:qnas:list",
      },
    );

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "Q&A 목록 조회에 실패했습니다.");
    }

    return {
      rows: response.data.map(normalizeHospitalChatbotQna),
      meta: null,
    };
  }, []);

  const { rows, error, loading, refreshing, fetchList } = useListData({
    cacheNamespace: "hospital-chatbot-qnas-board",
    query,
    fetchRows,
    errorMessage: "Q&A 목록 조회 중 오류가 발생했습니다.",
  });

  const loadTree = React.useCallback(async () => {
    treeController.current?.abort();
    const controller = new AbortController();
    treeController.current = controller;
    setTreeError(null);
    setTreeLoading(true);
    try {
      const response = await api.get<HospitalChatbotQnaTreeItem[]>("/hospital-chatbot/qnas/tree", undefined, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (!isApiSuccess(response)) throw new Error("상위 항목을 불러오지 못했습니다.");
      setParentOptions(response.data);
    } catch {
      if (!controller.signal.aborted) setTreeError("상위 항목을 불러오지 못했습니다.");
    } finally {
      if (!controller.signal.aborted) setTreeLoading(false);
    }
  }, []);
  React.useEffect(() => {
    void loadTree();
    return () => treeController.current?.abort();
  }, [loadTree]);

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseHospitalChatbotQnaTableState(params);
      setSearchInput(next.q);
      setRootId(next.rootId);
      setStatusInput(next.status);
      setAppliedFilters({ q: next.q, status: next.status });
      setSortState(next.sortState);
    },
  });

  React.useEffect(() => {
    if (highlightedRowId === null) return;
    const timer = window.setTimeout(() => setHighlightedRowId(null), 2600);
    return () => window.clearTimeout(timer);
  }, [highlightedRowId]);

  React.useEffect(() => {
    if (
      !treeLoading &&
      !treeError &&
      rootId !== null &&
      !parentOptions.some((item) => item.id === rootId && item.parent_id == null)
    ) {
      setRootId(null);
    }
  }, [parentOptions, rootId, treeError, treeLoading]);

  const applyFilters = React.useCallback(() => {
    setAppliedFilters({ q: searchInput.trim(), status: statusInput });
  }, [searchInput, statusInput]);

  const resetFilters = React.useCallback(() => {
    setRootId(null);
    setSearchInput("");
    setStatusInput("");
    setAppliedFilters({ q: "", status: "" });
  }, []);

  const openCreate = React.useCallback(() => {
    if (!canCreateQna) return;
    setSelectedRow(null);
    setForm(DEFAULT_HOSPITAL_CHATBOT_QNA_FORM);
    setMutationError(null);
    setMode("create");
  }, [canCreateQna]);

  const openEdit = React.useCallback((row: HospitalChatbotQnaRow) => {
    setSelectedRow(row);
    setForm(qnaRowToForm(row));
    setMutationError(null);
    setMode("edit");
  }, []);

  const closeModal = React.useCallback(() => {
    if (submitting || deleting) return;
    setMode(null);
    setSelectedRow(null);
    setMutationError(null);
  }, [deleting, submitting]);

  const submit = React.useCallback(async () => {
    if (mode === null || (mode === "create" ? !canCreateQna : !canUpdateQna)) return;
    const localError = validateHospitalChatbotQnaForm(form);
    if (localError) {
      setMutationError(localError);
      return;
    }

    const editing = mode === "edit" && selectedRow !== null;
    setSubmitting(true);
    setMutationError(null);

    try {
      const payload = buildHospitalChatbotQnaPayload(form);
      const response = editing
        ? await api.patch<HospitalChatbotQnaApiItem>(`/hospital-chatbot/qnas/${selectedRow.id}`, payload)
        : await api.post<HospitalChatbotQnaApiItem>("/hospital-chatbot/qnas", payload);

      if (!isApiSuccess(response)) {
        setMutationError(
          qnaValidationMessage(response.error.details) || response.error.message || "Q&A 저장에 실패했습니다.",
        );
        return;
      }

      setHighlightedRowId(response.data.id);
      setMode(null);
      setSelectedRow(null);
      showAlert({
        variant: "success",
        title: editing ? "Q&A 수정 완료" : "Q&A 등록 완료",
        message: "병의원 챗봇에 반영될 내용을 저장했습니다.",
      });
      await fetchList(true);
      await loadTree();
    } catch {
      setMutationError("Q&A 저장 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }, [canCreateQna, canUpdateQna, fetchList, form, mode, selectedRow, showAlert, loadTree]);

  const deleteSelected = React.useCallback(async () => {
    if (!canDeleteQna || !deleteRow || deleting) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const response = await api.delete<{ deleted: boolean; id: number }>(`/hospital-chatbot/qnas/${deleteRow.id}`);
      if (!isApiSuccess(response)) {
        throw new Error(
          qnaValidationMessage(response.error.details) || response.error.message || "Q&A 삭제에 실패했습니다.",
        );
      }

      setDeleteRow(null);
      showAlert({ variant: "success", title: "Q&A 삭제 완료", message: "병의원 챗봇 목록에서 제외했습니다." });
      await fetchList(true);
      await loadTree();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Q&A 삭제 중 오류가 발생했습니다.");
    } finally {
      setDeleting(false);
    }
  }, [canDeleteQna, fetchList, deleteRow, deleting, showAlert, loadTree]);

  const moveQna = React.useCallback(
    async (id: number, move: QnaMove) => {
      if (!canUpdateQna || moveLock.current) return;
      moveLock.current = true;
      setMoving(true);
      try {
        const response = await api.patch<HospitalChatbotQnaApiItem>(`/hospital-chatbot/qnas/${id}`, move);
        if (!isApiSuccess(response))
          throw new Error(
            qnaValidationMessage(response.error.details) || response.error.message || "Q&A 이동에 실패했습니다.",
          );
        setHighlightedRowId(id);
        await fetchList(true);
        await loadTree();
      } catch (error) {
        showAlert({
          variant: "error",
          title: "Q&A 이동 실패",
          message: error instanceof Error ? error.message : "Q&A 이동 중 오류가 발생했습니다.",
        });
      } finally {
        moveLock.current = false;
        setMoving(false);
      }
    },
    [canUpdateQna, fetchList, loadTree, showAlert],
  );

  return (
    <>
      <div className="space-y-4">
        <ListBoard>
          <HospitalChatbotQnaFilters
            searchInput={searchInput}
            statusInput={statusInput}
            onSearchInputChange={setSearchInput}
            onStatusInputChange={(status) => {
              setStatusInput(status);
              setAppliedFilters((current) => ({ ...current, status }));
            }}
            onApply={applyFilters}
            onReset={resetFilters}
            onCreate={canCreateQna ? openCreate : undefined}
          />
          <HospitalChatbotQnaTable
            toolbar={
              <HospitalChatbotQnaRootFilter
                items={parentOptions}
                selectedId={rootId}
                loading={treeLoading}
                error={treeError ? "대분류를 불러오지 못했습니다." : null}
                onSelect={(id) => {
                  setRootId(id);
                }}
                onRetry={() => void loadTree()}
              />
            }
            treeItems={parentOptions}
            canMove={canUpdateQna}
            canDelete={canDeleteQna}
            moveDisabled={
              !canUpdateQna ||
              moving ||
              loading ||
              refreshing ||
              treeLoading ||
              !!treeError ||
              !!error ||
              !!appliedFilters.q ||
              (!!appliedFilters.status && appliedFilters.status.split(",").length !== 2) ||
              sortState.field !== "sort_order" ||
              sortState.direction !== "asc"
            }
            onMove={(id, move) => void moveQna(id, move)}
            rows={rows}
            loading={loading}
            refreshing={refreshing}
            error={error}
            highlightedRowId={highlightedRowId}
            sortState={sortState}
            onToggleSort={(field: HospitalChatbotQnaSortField) => {
              setSortState((current) => nextHospitalChatbotQnaSort(current, field));
            }}
            onRowClick={openEdit}
            onDelete={(row) => {
              setDeleteRow(row);
              setDeleteError(null);
            }}
            deleteDisabled={moving || deleting || refreshing}
          />
        </ListBoard>
      </div>

      <HospitalChatbotQnaModal
        parentOptions={parentOptions.filter(
          (item) =>
            item.id !== selectedRow?.id &&
            !(item.ancestor_ids ?? []).includes(selectedRow?.id ?? -1) &&
            (item.depth ?? 1) < 3,
        )}
        treeError={treeError}
        treeLoading={treeLoading}
        onReloadTree={() => void loadTree()}
        isOpen={mode !== null}
        mode={mode ?? "create"}
        readOnly={mode === "create" ? !canCreateQna : !canUpdateQna}
        form={form}
        submitting={submitting}
        error={mutationError}
        onChange={(next) => {
          setForm(next);
          setMutationError(null);
        }}
        onClose={closeModal}
        onSubmit={() => void submit()}
      />
      <Modal
        isOpen={canDeleteQna && deleteRow !== null}
        aria-label="Q&A 삭제"
        onClose={() => {
          if (!deleting) setDeleteRow(null);
        }}
        className="mx-4 w-full max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>Q&A 삭제</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm leading-6 break-words text-gray-700">{deleteRow?.question} Q&A를 삭제하시겠습니까?</p>
            {deleteError && (
              <p role="alert" className="mt-2 text-xs leading-5 text-error-500">
                {deleteError}
              </p>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={() => setDeleteRow(null)} disabled={deleting}>
              취소
            </Button>
            <Button variant="brand" onClick={() => void deleteSelected()} disabled={deleting}>
              {deleting ? "삭제 중..." : "삭제"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </>
  );
}
