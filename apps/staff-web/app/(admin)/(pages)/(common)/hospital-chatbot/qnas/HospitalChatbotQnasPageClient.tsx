"use client";

import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { isApiSuccess } from "@beaulab/types";
import { useGlobalAlert, type DataTableMeta } from "@beaulab/ui-admin";

import { HospitalChatbotQnaFilters } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaFilters";
import { HospitalChatbotQnaModal } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaModal";
import { HospitalChatbotQnaTable } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaTable";
import { useListData } from "@/hooks/common/useListData";
import { useSyncCurrentPageQuery } from "@/hooks/common/useSyncCurrentPageQuery";
import { api } from "@/lib/common/api";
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
} from "@/lib/hospital-chatbot/qna";

export default function HospitalChatbotQnasPageClient() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { showAlert } = useGlobalAlert();
  const [initialState] = React.useState(() =>
    parseHospitalChatbotQnaTableState(new URLSearchParams(searchParams.toString())),
  );
  const [searchInput, setSearchInput] = React.useState(initialState.q);
  const [categoryInput, setCategoryInput] = React.useState(initialState.category);
  const [statusInput, setStatusInput] = React.useState(initialState.status);
  const [appliedFilters, setAppliedFilters] = React.useState({
    q: initialState.q,
    category: initialState.category,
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

  useSyncCurrentPageQuery({
    pathname,
    queryString,
    searchParams,
    onNavigate: (params) => {
      const next = parseHospitalChatbotQnaTableState(params);
      setSearchInput(next.q);
      setCategoryInput(next.category);
      setStatusInput(next.status);
      setAppliedFilters({ q: next.q, category: next.category, status: next.status });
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
    setAppliedFilters({ q: searchInput.trim(), category: categoryInput.trim(), status: statusInput });
  }, [categoryInput, searchInput, statusInput]);

  const resetFilters = React.useCallback(() => {
    setSearchInput("");
    setCategoryInput("");
    setStatusInput("");
    setPage(1);
    setAppliedFilters({ q: "", category: "", status: "" });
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
          categoryInput={categoryInput}
          statusInput={statusInput}
          onSearchInputChange={setSearchInput}
          onCategoryInputChange={setCategoryInput}
          onStatusInputChange={setStatusInput}
          onApply={applyFilters}
          onReset={resetFilters}
          onCreate={openCreate}
        />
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

      <HospitalChatbotQnaModal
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
