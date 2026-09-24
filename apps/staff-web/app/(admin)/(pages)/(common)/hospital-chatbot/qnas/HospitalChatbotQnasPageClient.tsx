"use client";

import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { isApiSuccess } from "@beaulab/types";
import { useGlobalAlert, type DataTableMeta } from "@beaulab/ui-admin";

import { HospitalChatbotQnaFilters } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaFilters";
import { HospitalChatbotQnaModal } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaModal";
import { HospitalChatbotQnaFolderPanel } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaFolderPanel";
import { HospitalChatbotQnaTable } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaTable";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { api } from "@/lib/common/api";
import type { HospitalChatbotFolderMove } from "@/lib/hospital-chatbot/folder-drag";
import {
  DEFAULT_HOSPITAL_CHATBOT_QNA_FORM,
  buildHospitalChatbotQnaPayload,
  buildHospitalChatbotQnaQuery,
  buildHospitalChatbotQnaQueryString,
  nextHospitalChatbotQnaSort,
  normalizeHospitalChatbotQna,
  parseHospitalChatbotQnaTableState,
  qnaRowToForm,
  validateHospitalChatbotQnaForm,
  type HospitalChatbotQnaApiItem,
  type HospitalChatbotQnaForm,
  type HospitalChatbotQnaRow,
  type HospitalChatbotQnaSortField,
  type HospitalChatbotQnaSortState,
  flattenFolderOptions,
  type HospitalChatbotQnaFolderNode,
} from "@/lib/hospital-chatbot/qna";

export default function HospitalChatbotQnasPageClient() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { showAlert } = useGlobalAlert();
  const [initialState] = React.useState(() =>
    parseHospitalChatbotQnaTableState(new URLSearchParams(searchParams.toString())),
  );
  const [searchInput, setSearchInput] = React.useState(initialState.q);
  const [folderId, setFolderId] = React.useState<number | null>(initialState.folderId);
  const [folderTree, setFolderTree] = React.useState<HospitalChatbotQnaFolderNode[]>([]);
  const [folderBusy, setFolderBusy] = React.useState(false);
  const [statusInput, setStatusInput] = React.useState(initialState.status);
  const [appliedFilters, setAppliedFilters] = React.useState({
    q: initialState.q,
    folderId: initialState.folderId,
    status: initialState.status,
  });
  const [sortState, setSortState] = React.useState<HospitalChatbotQnaSortState>(initialState.sortState);
  const [page, setPage] = React.useState(initialState.page);
  const [mode, setMode] = React.useState<"create" | "edit" | null>(null);
  const [selectedRow, setSelectedRow] = React.useState<HospitalChatbotQnaRow | null>(null);
  const [form, setForm] = React.useState<HospitalChatbotQnaForm>(DEFAULT_HOSPITAL_CHATBOT_QNA_FORM);
  const [mutationError, setMutationError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [highlightedRowId, setHighlightedRowId] = React.useState<number | null>(null);

  const query = React.useMemo(
    () => buildHospitalChatbotQnaQuery({ ...appliedFilters, sortState, page }),
    [appliedFilters, page, sortState],
  );
  const queryString = React.useMemo(() => buildHospitalChatbotQnaQueryString(query), [query]);

  const fetchRows = React.useCallback(async (nextQuery: typeof query, signal: AbortSignal) => {
    const response = await api.get<HospitalChatbotQnaApiItem[]>("/hospital-chatbot/qnas", nextQuery, {
      signal,
      latestKey: "hospital-chatbot:qnas:list",
    });

    if (!isApiSuccess(response)) {
      throw new Error(response.error.message || "Q&A 목록 조회에 실패했습니다.");
    }

    const meta = response.meta as DataTableMeta | null;
    return {
      rows: response.data.map(normalizeHospitalChatbotQna),
      meta: meta
        ? {
            current_page: meta.current_page,
            per_page: meta.per_page,
            total: meta.total,
            last_page: meta.last_page,
          }
        : null,
    };
  }, []);

  const { rows, meta, error, loading, refreshing, fetchList } = useListData({
    cacheNamespace: "hospital-chatbot-qnas",
    query,
    fetchRows,
    errorMessage: "Q&A 목록 조회 중 오류가 발생했습니다.",
  });

  const folderOptions = React.useMemo(() => flattenFolderOptions(folderTree), [folderTree]);

  const loadFolders = React.useCallback(async () => {
    try {
      const response = await api.get<HospitalChatbotQnaFolderNode[]>("/hospital-chatbot/qna-folders", undefined, {
        latestKey: "hospital-chatbot:qna-folders",
      });

      if (isApiSuccess(response)) setFolderTree(response.data);
    } catch {
      // 뒤이어 온 요청이 앞선 요청을 끊은 것이거나 일시적인 실패다.
      // 트리는 목록을 막지 않으므로 이전 상태를 그대로 둔다.
    }
  }, []);

  React.useEffect(() => {
    void loadFolders();
  }, [loadFolders]);

  /** 폴더 생성·이름변경·삭제를 한 경로로 처리한다. 응답이 갱신된 트리를 그대로 준다. */
  const runFolderAction = React.useCallback(
    async (action: () => Promise<unknown>, failureTitle: string) => {
      setFolderBusy(true);

      try {
        const response = (await action()) as { success: boolean; data?: HospitalChatbotQnaFolderNode[]; error?: { message?: string } };

        if (!response.success) {
          showAlert({
            variant: "error",
            title: failureTitle,
            message: response.error?.message || "요청을 처리하지 못했습니다.",
          });
          return;
        }

        if (response.data) setFolderTree(response.data);
        // 폴더가 바뀌면 목록의 분류 표시도 달라진다.
        void fetchList(true);
      } catch {
        showAlert({ variant: "error", title: failureTitle, message: "요청을 처리하는 중 오류가 발생했습니다." });
      } finally {
        setFolderBusy(false);
      }
    },
    [fetchList, showAlert],
  );

  const createFolder = React.useCallback(
    (parentId: number | null) => {
      const name = window.prompt(parentId === null ? "대분류 이름" : "소분류 이름")?.trim();
      if (!name) return;

      void runFolderAction(
        () => api.post("/hospital-chatbot/qna-folders", { name, parent_id: parentId }),
        "폴더 추가 실패",
      );
    },
    [runFolderAction],
  );

  const renameFolder = React.useCallback(
    (folder: HospitalChatbotQnaFolderNode) => {
      const name = window.prompt("폴더 이름", folder.name)?.trim();
      if (!name || name === folder.name) return;

      void runFolderAction(
        () => api.patch(`/hospital-chatbot/qna-folders/${folder.id}`, { name, sort_order: folder.sort_order }),
        "폴더 이름 변경 실패",
      );
    },
    [runFolderAction],
  );

  const moveFolder = React.useCallback(
    (folderId: number, move: HospitalChatbotFolderMove) => {
      void runFolderAction(
        () =>
          api.patch(`/hospital-chatbot/qna-folders/${folderId}/move`, {
            parent_id: move.parentId,
            position: move.position,
          }),
        "폴더 이동 실패",
      );
    },
    [runFolderAction],
  );

  const deleteFolder = React.useCallback(
    (folder: HospitalChatbotQnaFolderNode) => {
      if (!window.confirm(`'${folder.name}' 폴더를 삭제할까요?`)) return;

      void runFolderAction(async () => {
        const response = await api.delete(`/hospital-chatbot/qna-folders/${folder.id}`);
        if (folderId === folder.id) setFolderId(null);
        return response;
      }, "폴더 삭제 실패");
    },
    [folderId, runFolderAction],
  );


  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseHospitalChatbotQnaTableState(params);
      setSearchInput(next.q);
      setFolderId(next.folderId);
      setStatusInput(next.status);
      setAppliedFilters({ q: next.q, folderId: next.folderId, status: next.status });
      setSortState(next.sortState);
      setPage(next.page);
    },
  });

  React.useEffect(() => {
    if (highlightedRowId === null) return;
    const timer = window.setTimeout(() => setHighlightedRowId(null), 2600);
    return () => window.clearTimeout(timer);
  }, [highlightedRowId]);

  const applyFilters = React.useCallback(() => {
    setPage(1);
    setAppliedFilters({ q: searchInput.trim(), folderId, status: statusInput });
  }, [folderId, searchInput, statusInput]);

  const resetFilters = React.useCallback(() => {
    setSearchInput("");
    setFolderId(null);
    setStatusInput("");
    setPage(1);
    setAppliedFilters({ q: "", folderId: null, status: "" });
  }, []);

  const openCreate = React.useCallback(() => {
    setSelectedRow(null);
    setForm(DEFAULT_HOSPITAL_CHATBOT_QNA_FORM);
    setMutationError(null);
    setMode("create");
  }, []);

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
        setMutationError(response.error.message || "Q&A 저장에 실패했습니다.");
        return;
      }

      setHighlightedRowId(response.data.id);
      setMode(null);
      setSelectedRow(null);
      showAlert({
        variant: "success",
        title: editing ? "Q&A 수정 완료" : "Q&A 등록 완료",
        message: "병원 챗봇에 반영될 내용을 저장했습니다.",
      });
      await fetchList(true);
    } catch {
      setMutationError("Q&A 저장 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }, [fetchList, form, mode, selectedRow, showAlert]);

  const deleteSelected = React.useCallback(async () => {
    if (!selectedRow) return;
    setDeleting(true);
    setMutationError(null);

    try {
      const response = await api.delete<{ deleted: boolean; id: number }>(`/hospital-chatbot/qnas/${selectedRow.id}`);
      if (!isApiSuccess(response)) {
        setMutationError(response.error.message || "Q&A 삭제에 실패했습니다.");
        return;
      }

      setMode(null);
      setSelectedRow(null);
      showAlert({ variant: "success", title: "Q&A 삭제 완료", message: "병원 챗봇 목록에서 제외했습니다." });
      await fetchList(true);
    } catch {
      setMutationError("Q&A 삭제 중 오류가 발생했습니다.");
    } finally {
      setDeleting(false);
    }
  }, [fetchList, selectedRow, showAlert]);

  return (
    <>
      <div className="space-y-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
          이 Q&A는 모든 병원에 공통으로 노출됩니다. 미노출 상태는 관리자 목록에만 남습니다.
        </div>
        <HospitalChatbotQnaFilters
          searchInput={searchInput}
          statusInput={statusInput}
          onSearchInputChange={setSearchInput}
          onStatusInputChange={setStatusInput}
          onApply={applyFilters}
          onReset={resetFilters}
          onCreate={openCreate}
        />
        <div className="flex items-start gap-4">
          <HospitalChatbotQnaFolderPanel
            tree={folderTree}
            selectedId={folderId}
            busy={folderBusy}
            onSelect={(next) => {
              setFolderId(next);
              setPage(1);
              setAppliedFilters((current) => ({ ...current, folderId: next }));
            }}
            onCreate={createFolder}
            onRename={renameFolder}
            onDelete={deleteFolder}
            onMove={moveFolder}
          />

          <div className="min-w-0 flex-1">
            <HospitalChatbotQnaTable
          rows={rows}
          meta={meta}
          loading={loading}
          refreshing={refreshing}
          error={error}
          highlightedRowId={highlightedRowId}
          sortState={sortState}
          onToggleSort={(field: HospitalChatbotQnaSortField) => {
            setPage(1);
            setSortState((current) => nextHospitalChatbotQnaSort(current, field));
          }}
              onGoPage={setPage}
              onRowClick={openEdit}
            />
          </div>
        </div>
      </div>

      <HospitalChatbotQnaModal
        folderOptions={folderOptions}
        isOpen={mode !== null}
        mode={mode ?? "create"}
        form={form}
        submitting={submitting}
        deleting={deleting}
        error={mutationError}
        onChange={(next) => {
          setForm(next);
          setMutationError(null);
        }}
        onClose={closeModal}
        onSubmit={() => void submit()}
        onDelete={() => void deleteSelected()}
      />
    </>
  );
}
