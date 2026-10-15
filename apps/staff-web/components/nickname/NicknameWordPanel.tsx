"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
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
  Plus,
  Switch,
  DeleteIconButton,
  useGlobalAlert,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { useListData } from "@/hooks/common/useListData";
import { formatKoreaDate } from "@/lib/common/date-time";
import { fetchWords, mutateWords, nicknameError } from "@/lib/nickname/api";
import { wordLabels, type WordMutation, type WordQuery, type WordRow, type WordType } from "@/lib/nickname/types";
import { NicknameWordModal } from "./NicknameWordModal";

const header = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
const cell = "px-3 py-3 text-theme-sm text-gray-700";

export function NicknameWordPanel({ type, onChanged }: { type: WordType; onChanged: () => void }) {
  const [query, setQuery] = React.useState<WordQuery>({ type, q: "", status: "", page: 1 });
  const [search, setSearch] = React.useState("");
  const [statuses, setStatuses] = React.useState<string[]>([]);
  const [statusOpen, setStatusOpen] = React.useState(false);
  const statusRef = React.useRef<HTMLDivElement>(null);
  const [selected, setSelected] = React.useState<WordRow[]>([]);
  const [dialog, setDialog] = React.useState<{ row: WordRow | null } | null>(null);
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
    cacheNamespace: "nickname-words",
    query,
    fetchRows: fetchWords,
    errorMessage: "단어 목록을 불러오지 못했습니다.",
  });
  const disabled = busy || loading || refreshing || !!loadError;
  const canManage = meta?.can_manage ?? false;

  React.useEffect(() => {
    if (!statusOpen) return;
    const close = (event: MouseEvent) => {
      if (!statusRef.current?.contains(event.target as Node)) setStatusOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setStatusOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [statusOpen]);

  function changeStatuses(next: string[]) {
    setStatuses(next);
    setQuery((current) => ({ ...current, status: next.length === 1 ? next[0] : "", page: 1 }));
  }

  const applySearch = () => setQuery((current) => ({ ...current, q: search.trim(), page: 1 }));
  React.useEffect(() => {
    setSelected([]);
  }, [rows, query]);
  React.useEffect(() => {
    if (!refreshing && meta && query.page > meta.last_page)
      setQuery((current) => ({ ...current, page: meta.last_page }));
  }, [meta, refreshing, query.page]);

  async function mutate(operation: WordMutation["operation"], targets: WordRow[]) {
    if (busyRef.current || !targets.length) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setDeleteError(null);
    try {
      await mutateWords({ type, operation, items: targets.map(({ id, lock_version }) => ({ id, lock_version })) });
      setSelected([]);
      setDeleting(null);
      onChanged();
      showAlert({
        variant: "success",
        title: "단어 설정 완료",
        message: operation === "delete" ? "단어를 삭제했습니다." : "사용 여부를 변경했습니다.",
      });
    } catch (reason) {
      if (operation === "delete") setDeleteError(nicknameError(reason));
      else setError(nicknameError(reason));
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
            headerClassName: `${header} w-11`,
            cellClassName: cell,
            header: (
              <FormCheckbox
                ariaLabel={`${wordLabels[type]} 현재 페이지 전체 선택`}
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
      key: "word",
      header: "단어",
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
      key: "status",
      header: "사용 여부",
      headerClassName: `${header} w-24`,
      cellClassName: cell,
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Switch
            checked={row.status === "ACTIVE"}
            disabled={!canManage || disabled}
            ariaLabel={`${row.word} 사용`}
            onChange={(checked) => void mutate(checked ? "enable" : "disable", [row])}
          />
        </div>
      ),
    },
    {
      key: "created",
      header: "등록일",
      headerClassName: `${header} w-28`,
      cellClassName: `${cell} whitespace-nowrap text-xs text-gray-500`,
      render: (row) => formatKoreaDate(row.created_at),
    },
    ...(canManage
      ? [
          {
            key: "delete",
            header: "삭제",
            headerClassName: `${header} w-16 text-center`,
            cellClassName: `${cell} text-center`,
            render: (row: WordRow) => (
              <DeleteIconButton
                type="button"
                aria-label={`${row.word} 삭제`}
                title="단어 삭제"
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
    <section className="min-w-0" aria-label={`${wordLabels[type]} 관리`}>
      <div className="flex items-center gap-3 px-5 pt-5 pb-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-sm font-semibold text-gray-800">{wordLabels[type]}</h2>
          {meta && (
            <p className="text-xs text-gray-500">
              전체 {meta.word_count.toLocaleString()}개{" "}
              <span className="ml-2 text-brand-500">사용 {meta.active_count.toLocaleString()}개</span>
            </p>
          )}
        </div>
      </div>
      <ListFilterPanel className="border-b-0 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="staff-filter-row w-[160px] shrink-0">
            <span className="staff-filter-inline-label">사용 여부</span>
            <div className="min-w-0 flex-1">
              <CheckboxFilterDropdown
                label={`${wordLabels[type]} 사용 여부`}
                hideLabel
                containerRef={statusRef}
                isOpen={statusOpen}
                onToggleOpen={() => setStatusOpen((value) => !value)}
                selectedValues={statuses}
                selectionDisplay="count"
                options={[
                  { value: "ACTIVE", label: "사용" },
                  { value: "INACTIVE", label: "미사용" },
                ]}
                onToggleValue={(value) =>
                  changeStatuses(
                    statuses.includes(value) ? statuses.filter((status) => status !== value) : [...statuses, value],
                  )
                }
                onToggleAll={() => changeStatuses(statuses.length === 2 ? [] : ["ACTIVE", "INACTIVE"])}
              />
            </div>
          </div>
          <div className="ml-auto flex max-w-[400px] min-w-[280px] flex-1 items-center gap-2">
            <ListSearchInput
              aria-label={`${wordLabels[type]} 검색`}
              placeholder="단어 검색"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  applySearch();
                }
              }}
              maxLength={40}
            />
            <ListSearchButton onClick={applySearch} />
            <ListResetButton
              onClick={() => {
                setSearch("");
                setStatuses([]);
                setStatusOpen(false);
                setQuery({ type, q: "", status: "", page: 1 });
              }}
            />
            {canManage && (
              <Button variant="brand" size="filter" disabled={busy} onClick={() => setDialog({ row: null })}>
                <Plus className="size-4" />
                추가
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

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3 text-xs">
          <span className="mr-1 font-medium text-gray-600">{selected.length}개 선택</span>
          <Button
            size="sm"
            variant="outline"
            className="h-8 px-3"
            disabled={disabled}
            onClick={() => void mutate("enable", selected)}
          >
            사용
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 px-3"
            disabled={disabled}
            onClick={() => void mutate("disable", selected)}
          >
            미사용
          </Button>
          <DeleteIconButton
            type="button"
            title="선택한 단어 삭제"
            aria-label="선택한 단어 삭제"
            className="border border-input bg-background shadow-xs"
            disabled={disabled}
            onClick={() => {
              setDeleteError(null);
              setDeleting(selected);
            }}
          />
        </div>
      )}
      <DataTable
        variant="embedded"
        stickyHeader
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.id}
        tableClassName="w-full table-fixed border-t border-gray-200"
        loading={loading}
        loadingVariant="spinner"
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
        emptyText="조건에 맞는 단어가 없습니다."
      />
      {dialog && <NicknameWordModal type={type} row={dialog.row} onClose={() => setDialog(null)} onSaved={onChanged} />}
      <Modal
        isOpen={!!deleting}
        onClose={() => {
          if (!busy) setDeleting(null);
        }}
        className="max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>{wordLabels[type]} 삭제</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm break-all text-gray-700">
              {deleting?.length === 1 ? `‘${deleting[0].word}’ 단어를` : `선택한 ${deleting?.length ?? 0}개 단어를`}{" "}
              삭제하시겠습니까?
            </p>
            <p className="mt-2 text-sm text-gray-500">기존 회원의 닉네임은 변경되지 않습니다.</p>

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
