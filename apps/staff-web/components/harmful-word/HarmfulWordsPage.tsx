"use client";
import { useImmediateListFilters } from "@/hooks/common/useImmediateListFilters";

import {
  ListFilterPanel,
  ListSearchInput,
  ListSearchButton,
  ListResetButton,
  ListBoard,
} from "@/components/common/ListBoard";
import React from "react";
import {
  Button,
  CheckboxFilterDropdown,
  DataTable,
  FormCheckbox,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  SquarePlus,
  ScanText,
  Switch,
  DeleteIconButton,
  useGlobalAlert,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { useListData } from "@/hooks/common/useListData";
import { errorMessage, fetchWords, mutateWords } from "@/lib/harmful-word/api";
import { MODES, SCOPES, STATUSES, type WordQuery, type WordRow } from "@/lib/harmful-word/types";
import { HarmfulWordModal } from "./HarmfulWordModal";
import { HarmfulWordCheckModal } from "./HarmfulWordCheckModal";

function MultiFilter({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <div role="group" aria-label={label}>
      <CheckboxFilterDropdown
        label={label}
        hideLabel
        containerRef={ref}
        selectedValues={value}
        options={options}
        isOpen={open}
        onToggleOpen={() => setOpen(!open)}
        onToggleValue={(v) => onChange(value.includes(v) ? value.filter((item) => item !== v) : [...value, v])}
        onToggleAll={() => onChange(value.length === options.length ? [] : options.map((item) => item.value))}
        selectionDisplay="count"
      />
    </div>
  );
}

const emptyQuery: WordQuery = { q: "", scopes: [], statuses: [], page: 1 };
const header = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
const cell = "px-3 py-4 text-start align-middle text-theme-sm text-gray-700";
const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
});

export function HarmfulWordsPage() {
  const [query, setQuery] = React.useState<WordQuery>(emptyQuery);
  const [draft, setDraft] = React.useState<WordQuery>(emptyQuery);
  useImmediateListFilters(
    { scopes: draft.scopes, statuses: draft.statuses },
    { scopes: query.scopes, statuses: query.statuses },
    (next) => setQuery((current) => ({ ...current, ...next, page: 1 })),
  );
  const [selected, setSelected] = React.useState<WordRow[]>([]);
  const [dialog, setDialog] = React.useState<{ row: WordRow | null } | null>(null);
  const [checkOpen, setCheckOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<WordRow[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const busyRef = React.useRef(false);
  const { showAlert } = useGlobalAlert();
  const {
    rows,
    meta,
    loading,
    refreshing,
    error: loadError,
    fetchList,
  } = useListData({
    cacheNamespace: "harmful-words",
    query,
    fetchRows: fetchWords,
    errorMessage: "금지어 목록을 불러오지 못했습니다.",
  });
  const canManage = meta?.can_manage ?? false;
  const disabled = busy || loading || refreshing || !!loadError;
  React.useEffect(() => {
    setSelected([]);
  }, [rows, query]);
  React.useEffect(() => {
    if (!refreshing && meta && query.page > meta.last_page)
      setQuery((current) => ({ ...current, page: meta.last_page }));
  }, [meta, query.page, refreshing]);

  async function mutate(operation: "enable" | "disable" | "delete", targets: WordRow[]) {
    if (busyRef.current || !targets.length) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setDeleteError(null);
    try {
      await mutateWords({ operation, items: targets.map(({ id, lock_version }) => ({ id, lock_version })) });
      setSelected([]);
      setDeleting(null);
      showAlert({
        variant: "success",
        title: "금지어 설정 완료",
        message: operation === "delete" ? "금지어를 삭제했습니다." : "사용 여부를 변경했습니다.",
      });
    } catch (reason) {
      if (operation === "delete") setDeleteError(errorMessage(reason));
      else setError(errorMessage(reason));
      void fetchList(true);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  const columns: DataTableColumn<WordRow>[] = [
    ...(canManage
      ? [
          {
            key: "select",
            headerClassName: `${header} w-12`,
            cellClassName: cell,
            header: (
              <FormCheckbox
                ariaLabel="현재 페이지 전체 선택"
                checked={rows.length > 0 && selected.length === rows.length}
                indeterminate={selected.length > 0 && selected.length < rows.length}
                disabled={disabled || !rows.length}
                onChange={(checked) => setSelected(checked ? rows : [])}
              />
            ),
            render: (row: WordRow) => (
              <div onClick={(event) => event.stopPropagation()}>
                <FormCheckbox
                  ariaLabel={`${row.word} 선택`}
                  checked={selected.some((item) => item.id === row.id)}
                  disabled={disabled}
                  onChange={(checked) =>
                    setSelected((current) =>
                      checked ? [...current, row] : current.filter((item) => item.id !== row.id),
                    )
                  }
                />
              </div>
            ),
          },
        ]
      : []),
    {
      key: "id",
      header: "ID",
      headerClassName: `${header} w-[72px]`,
      cellClassName: cell,
      render: (row) => row.id,
    },
    {
      key: "word",
      header: "금지어",
      headerClassName: header,
      cellClassName: `${cell} break-all`,
      render: (row) =>
        canManage ? (
          <button
            type="button"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              setDialog({ row });
            }}
            className="text-left font-medium hover:text-brand-500 disabled:cursor-default"
          >
            {row.word}
          </button>
        ) : (
          row.word
        ),
    },
    {
      key: "scopes",
      header: "적용 영역",
      headerClassName: `${header} w-[260px]`,
      cellClassName: cell,
      render: (row) =>
        SCOPES.filter((scope) => row.scopes.includes(scope.value))
          .map((scope) => scope.label)
          .join(", "),
    },
    {
      key: "mode",
      header: "차단 기준",
      headerClassName: `${header} w-[180px]`,
      cellClassName: cell,
      render: (row) => (
        <>
          <span>{MODES.find((mode) => mode.value === row.matching_mode)?.label}</span>
          {row.detect_variants && <span className="mt-1 block text-xs text-gray-400">변형 표현 포함</span>}
        </>
      ),
    },
    {
      key: "status",
      header: "사용 여부",
      headerClassName: `${header} w-28`,
      cellClassName: cell,
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Switch
            ariaLabel={`${row.word} 사용 여부`}
            checked={row.status === "ACTIVE"}
            disabled={!canManage || disabled}
            onChange={(checked) => void mutate(checked ? "enable" : "disable", [row])}
          />
        </div>
      ),
    },
    {
      key: "updated",
      header: "최근 수정일",
      headerClassName: `${header} w-32`,
      cellClassName: `${cell} whitespace-nowrap text-gray-500`,
      render: (row) => dateFormatter.format(new Date(row.updated_at)),
    },
    ...(canManage
      ? [
          {
            key: "delete",
            header: "삭제",
            headerClassName: "w-16 px-3 py-3 text-center text-theme-xs font-semibold text-gray-600",
            cellClassName: "px-3 py-4 text-center align-middle",
            render: (row: WordRow) => (
              <DeleteIconButton
                type="button"
                title="금지어 삭제"
                aria-label={`${row.word} 삭제`}
                disabled={disabled}
                onClick={(event) => {
                  event.stopPropagation();
                  setDeleteError(null);
                  setDeleting([row]);
                }}
              />
            ),
          },
        ]
      : []),
  ];
  return (
    <section className="min-w-0 space-y-4" aria-label="금지어 설정">
      <ListBoard>
        <ListFilterPanel>
          <div className="staff-list-filter-layout">
            <div className="staff-list-filter-fields">
              <div className="staff-filter-row w-[210px]">
                <span className="staff-filter-inline-label">적용 영역</span>
                <div className="min-w-0 flex-1">
                  <MultiFilter
                    label="적용 영역"
                    options={[...SCOPES]}
                    value={draft.scopes}
                    onChange={(scopes) => setDraft((current) => ({ ...current, scopes }))}
                  />
                </div>
              </div>
              <div className="staff-filter-row w-[200px]">
                <span className="staff-filter-inline-label">사용 여부</span>
                <div className="min-w-0 flex-1">
                  <MultiFilter
                    label="사용 여부"
                    options={STATUSES}
                    value={draft.statuses}
                    onChange={(statuses) => setDraft((current) => ({ ...current, statuses }))}
                  />
                </div>
              </div>
            </div>
            <div className="staff-list-filter-search">
              <label htmlFor="harmful-word-search" className="sr-only">
                검색
              </label>
              <div className="relative min-w-0 flex-1">
                <ListSearchInput
                  id="harmful-word-search"
                  aria-label="금지어 검색"
                  placeholder="금지어"
                  maxLength={100}
                  value={draft.q}
                  onChange={(event) => setDraft((current) => ({ ...current, q: event.target.value }))}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing)
                      setQuery({ ...draft, q: draft.q.trim(), page: 1 });
                  }}
                />
              </div>
              <ListSearchButton
                variant="brand"
                size="filter"
                onClick={() => setQuery({ ...draft, q: draft.q.trim(), page: 1 })}
              />
              <ListResetButton
                variant="brandOutline"
                size="filter"
                onClick={() => {
                  setDraft(emptyQuery);
                  setQuery(emptyQuery);
                }}
              />
              {canManage && (
                <Button variant="brand" size="filter" onClick={() => setDialog({ row: null })} disabled={busy}>
                  <SquarePlus className="size-5" />
                  금지어 등록
                </Button>
              )}
            </div>
          </div>
        </ListFilterPanel>
        {error && (
          <p role="alert" className="px-5 py-3 text-sm text-error-500">
            {error}
          </p>
        )}

        <DataTable
          toolbar={
            <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                {selected.length > 0 && (
                  <>
                    <span className="mr-1 text-sm text-gray-500">{selected.length}개 선택</span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-3"
                      disabled={disabled}
                      onClick={() => void mutate("enable", selected)}
                    >
                      사용
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-3"
                      disabled={disabled}
                      onClick={() => void mutate("disable", selected)}
                    >
                      미사용
                    </Button>
                    <DeleteIconButton
                      type="button"
                      title="선택한 금지어 삭제"
                      aria-label="선택한 금지어 삭제"
                      disabled={disabled}
                      onClick={() => {
                        setDeleteError(null);
                        setDeleting(selected);
                      }}
                    />
                  </>
                )}
              </div>
              <Button variant="outline" size="sm" className="h-9 px-3" onClick={() => setCheckOpen(true)}>
                <ScanText className="size-4" />
                문장 검사
              </Button>
            </div>
          }
          columns={columns}
          rows={rows}
          getRowKey={(row) => row.id}
          tableClassName="w-full table-fixed"
          loading={loading}
          loadingVariant="spinner"
          loadingLabel="금지어 목록 불러오는 중"
          refreshing={refreshing}
          error={loadError}
          meta={meta}
          onGoPage={(page) => setQuery((current) => ({ ...current, page }))}
          onRowClick={
            canManage
              ? (row) => {
                  if (!disabled) setDialog({ row });
                }
              : undefined
          }
          isRowClickable={() => canManage && !disabled}
          getRowClassName={(row) => (selected.some((item) => item.id === row.id) ? "bg-brand-50" : undefined)}
          emptyText={
            query.q || query.scopes.length || query.statuses.length
              ? "조건에 맞는 금지어가 없습니다."
              : "등록된 금지어가 없습니다."
          }
        />
      </ListBoard>
      {dialog && <HarmfulWordModal row={dialog.row} onClose={() => setDialog(null)} />}
      {checkOpen && <HarmfulWordCheckModal onClose={() => setCheckOpen(false)} />}
      <Modal
        isOpen={!!deleting}
        onClose={() => {
          if (!busyRef.current) setDeleting(null);
        }}
        className="max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>금지어 삭제</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm break-all text-gray-700">
              {deleting?.length === 1 ? `‘${deleting[0].word}’ 금지어를` : `선택한 ${deleting?.length ?? 0}개 금지어를`}{" "}
              삭제하시겠습니까?
            </p>

            {deleteError && (
              <p role="alert" className="mt-3 text-sm text-error-500">
                {deleteError}
              </p>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>
              취소
            </Button>
            <Button variant="brand" disabled={busy} onClick={() => void mutate("delete", deleting ?? [])}>
              삭제
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </section>
  );
}
