"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  ArrowDown,
  ArrowUp,
  Button,
  DataTable,
  DeleteIconButton,
  FormCheckbox,
  HelpPopover,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  Pencil,
  Plus,
  SegmentedTabs,
  Select,
  Switch,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { ListBoard, ListSearchInput } from "@/components/common/ListBoard";
import { api } from "@/lib/common/api";
import { apiErrorMessage } from "@/lib/common/exposure";
import { categoryAncestors, includedCategoryIds } from "@/lib/category-management/hierarchy";
import type { CategoryTopic, ManagedCategory } from "@/lib/category-management/types";
import { useCategoryMoveHighlight } from "./useCategoryMoveHighlight";

type MenuCategory = Pick<
  ManagedCategory,
  "id" | "parent_id" | "depth" | "name" | "full_path" | "group_code" | "status"
> & { domain: string };
type TopicState = { version: string; rows: CategoryTopic[]; categories: MenuCategory[]; can_manage: boolean };
const domains = [
  { value: "HOSPITAL_SUBJECT", label: "병의원" },
  { value: "DOCTOR_SUBJECT", label: "의료진" },
  { value: "HOSPITAL_MEDICAL", label: "이벤트" },
  { value: "HOSPITAL_REVIEW", label: "후기" },
  { value: "HOSPITAL_VIDEO", label: "동영상" },
  { value: "TALK", label: "토크" },
  { value: "HOSPITAL_EVALUATION", label: "병의원 평가" },
];
const groups = [
  { value: "SURGERY", label: "성형" },
  { value: "TREATMENT", label: "쁘띠" },
  { value: "", label: "공통" },
];
const sameIds = (left: number[], right: number[]) =>
  left.length === right.length && left.every((id) => right.includes(id));

export function CategoryTopicPanel({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [state, setState] = React.useState<TopicState | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [selectedGroup, setActiveGroup] = React.useState("SURGERY");
  const [dialog, setDialog] = React.useState<{ topic: CategoryTopic | null; deleting?: boolean } | null>(null);
  const [name, setName] = React.useState("");
  const [group, setGroup] = React.useState("");
  const [ids, setIds] = React.useState<number[]>([]);
  const [domain, setDomain] = React.useState(domains[0].value);
  const [categoryQuery, setCategoryQuery] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const savingRef = React.useRef(false);
  const [highlightedId, highlightMove] = useCategoryMoveHighlight();
  const allCategories = state?.categories ?? [];
  const byId = new Map(allCategories.map((row) => [row.id, row]));
  const hiddenCategoryIds = new Set(
    allCategories.filter((row) => row.domain === "BEAUTY" || row.domain === "BEAUTY_EXPERT").map((row) => row.id),
  );
  const managedRows =
    state?.rows.filter(
      (row) => !row.category_ids?.length || row.category_ids.some((id) => !hiddenCategoryIds.has(id)),
    ) ?? [];
  const groupOptions = groups.filter((item) => item.value || managedRows.some((row) => row.group_code === null));
  const activeGroup = groupOptions.some((item) => item.value === selectedGroup) ? selectedGroup : "SURGERY";
  const groupRows = managedRows.filter((row) => (row.group_code ?? "") === activeGroup);
  const includedIds = includedCategoryIds(allCategories, ids);
  const inheritedIds = new Set(
    allCategories
      .filter((row) => categoryAncestors(row, byId).some((parent) => ids.includes(parent.id)))
      .map((row) => row.id),
  );
  const categories = allCategories.filter(
    (row) =>
      row.domain === domain && row.full_path.toLocaleLowerCase().includes(categoryQuery.trim().toLocaleLowerCase()),
  );
  const selectableCategories = categories.filter((row) => !inheritedIds.has(row.id));
  const rows = groupRows.filter((row) =>
    (row.name + " " + row.code).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const changed =
    !dialog?.topic ||
    name.trim() !== dialog.topic.name ||
    group !== (dialog.topic.group_code ?? "") ||
    !sameIds(ids, dialog.topic.category_ids ?? []);

  React.useEffect(() => {
    const controller = new AbortController();
    api
      .get<TopicState>("/category-topics", undefined, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
        setState(response.data);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(reason instanceof Error ? reason.message : "앱 메뉴를 불러오지 못했습니다.");
      });
    return () => controller.abort();
  }, []);

  function open(topic: CategoryTopic | null, deleting = false) {
    if (savingRef.current) return;
    setDialog({ topic, deleting });
    setModalError(null);
    setName(topic?.name ?? "");
    setGroup(topic ? (topic.group_code ?? "") : activeGroup);
    setIds(topic?.category_ids ?? []);
    setCategoryQuery("");
    setDomain(domains[0].value);
  }

  async function mutate(
    payload: Record<string, unknown>,
    inModal = false,
    optimisticRows?: CategoryTopic[],
    movedId?: number,
  ) {
    if (!state || savingRef.current) return;
    const previous = state;
    savingRef.current = true;
    setSaving(true);
    onBusyChange(true);
    setError(null);
    setModalError(null);
    if (optimisticRows) setState({ ...state, rows: optimisticRows });
    if (movedId !== undefined) highlightMove(movedId);
    try {
      const response = await api.post<TopicState>("/category-topics", { version: state.version, ...payload });
      if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
      setState(response.data);
      if (movedId !== undefined) highlightMove(movedId);
      if (inModal) {
        setDialog(null);
        if (payload.operation === "create" || payload.operation === "update") setActiveGroup(group);
      }
    } catch (reason) {
      if (optimisticRows) setState(previous);
      if (movedId !== undefined) highlightMove(null);
      const message = reason instanceof Error ? reason.message : "저장하지 못했습니다.";
      if (inModal) setModalError(message);
      else setError(message);
    } finally {
      savingRef.current = false;
      setSaving(false);
      onBusyChange(false);
    }
  }

  function save() {
    if (!dialog || !state) return;
    if (dialog.deleting) {
      void mutate({ operation: "delete", id: dialog.topic?.id }, true);
      return;
    }
    if (!name.trim()) {
      setModalError("메뉴명을 입력해 주세요.");
      return;
    }
    // 수정창은 공개 여부를 덮어쓰지 않고 변경한 분류 연결만 저장한다.
    void mutate(
      {
        operation: dialog.topic ? "update" : "create",
        id: dialog.topic?.id,
        name: name.trim(),
        group_code: group || null,
        ...(!dialog.topic ? { is_menu_visible: true } : {}),
        ...(!dialog.topic || !sameIds(ids, dialog.topic.category_ids ?? []) ? { category_ids: ids } : {}),
      },
      true,
    );
  }

  function reorder(topic: CategoryTopic, direction: -1 | 1) {
    if (!state || savingRef.current) return;
    const index = groupRows.findIndex((row) => row.id === topic.id);
    const target = groupRows[index + direction];
    if (!target) return;
    const next = state.rows.map((row) => row.id);
    const from = next.indexOf(topic.id),
      to = next.indexOf(target.id);
    // 다른 그룹과 화면에서 제외한 뷰티 메뉴의 위치는 보존한다.
    [next[from], next[to]] = [next[to], next[from]];
    const topicsById = new Map(state.rows.map((row) => [row.id, row]));
    void mutate(
      { operation: "reorder", ids: next },
      false,
      next.map((id, index) => ({ ...topicsById.get(id)!, sort_order: index })),
      topic.id,
    );
  }

  function selectCategories(targets: MenuCategory[], checked: boolean) {
    const targetIds = targets.map((row) => row.id);
    if (checked) setIds((current) => [...new Set([...current, ...targetIds])]);
    else {
      const removed = includedCategoryIds(allCategories, targetIds);
      setIds((current) => current.filter((id) => !removed.has(id)));
    }
  }

  function renderLinkedCategories(topic: CategoryTopic) {
    const selected = new Set(topic.category_ids ?? []);
    const roots = allCategories.filter(
      (row) => selected.has(row.id) && !categoryAncestors(row, byId).some((parent) => selected.has(parent.id)),
    );
    const linkedDomains = domains
      .map((item) => ({ ...item, categories: roots.filter((row) => row.domain === item.value) }))
      .filter((item) => item.categories.length);
    return linkedDomains.length ? (
      <div className="flex flex-wrap gap-x-5 gap-y-1.5">
        {linkedDomains.map((item) => (
          <span key={item.value} className="min-w-0 break-words">
            <span className="mr-2 text-gray-400">{item.label}</span>
            {item.categories.map((row) => row.full_path).join(", ")}
          </span>
        ))}
      </div>
    ) : (
      "연결된 분류 없음"
    );
  }

  const columns: DataTableColumn<CategoryTopic>[] = [
    {
      key: "order",
      header: "순서",
      headerClassName: "w-11 px-2 text-left @min-[640px]/data-table:w-20 @min-[640px]/data-table:px-5",
      cellClassName: "px-2 text-xs tabular-nums text-gray-500 @min-[640px]/data-table:px-5",
      render: (row) => groupRows.findIndex((item) => item.id === row.id) + 1,
    },
    {
      key: "name",
      header: "메뉴명",
      headerClassName: "px-3 text-left @min-[640px]/data-table:w-44",
      cellClassName: "px-3 text-sm text-gray-800",
      render: (row) => (
        <div className="min-w-0 break-words">
          <span className="font-medium">{row.name}</span>
          <div className="mt-2 text-xs text-gray-600 @min-[640px]/data-table:hidden">{renderLinkedCategories(row)}</div>
        </div>
      ),
    },
    {
      key: "categories",
      header: "표시할 분류",
      headerClassName: "hidden px-3 text-left @min-[640px]/data-table:table-cell",
      cellClassName: "hidden px-3 text-xs text-gray-600 @min-[640px]/data-table:table-cell",
      render: renderLinkedCategories,
    },
    {
      key: "visible",
      header: (
        <div className="flex items-center gap-1 whitespace-nowrap">
          공개 여부
          <HelpPopover label="앱 메뉴 공개 안내">
            끄면 앱 메뉴 목록에서만 숨깁니다. 기존 콘텐츠의 분류·공개 상태와 직접 조회는 유지됩니다.
          </HelpPopover>
        </div>
      ),
      headerClassName: "w-[92px] px-2 text-left @min-[640px]/data-table:w-28 @min-[640px]/data-table:px-3",
      cellClassName: "px-2 @min-[640px]/data-table:px-3",
      render: (topic) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Switch
            checked={topic.is_menu_visible}
            disabled={saving || !state?.can_manage}
            ariaLabel={`${topic.name} 메뉴 공개`}
            onChange={(checked) => void mutate({ operation: "update", id: topic.id, is_menu_visible: checked })}
          />
        </div>
      ),
    },
    {
      key: "actions",
      header: "관리",
      headerClassName: "w-20 px-2 text-left @min-[640px]/data-table:w-[156px] @min-[640px]/data-table:px-3",
      cellClassName: "px-2 @min-[640px]/data-table:px-3",
      render: (topic) =>
        state?.can_manage ? (
          <div
            className="grid grid-cols-2 items-center gap-1 @min-[640px]/data-table:flex"
            onClick={(event) => event.stopPropagation()}
          >
            {[
              { direction: -1 as const, Icon: ArrowUp, label: "위로" },
              { direction: 1 as const, Icon: ArrowDown, label: "아래로" },
            ].map(({ direction, Icon, label }) => {
              const index = groupRows.findIndex((row) => row.id === topic.id);
              return (
                <button
                  key={direction}
                  type="button"
                  title={label}
                  aria-label={`${topic.name} ${label}`}
                  disabled={!!query.trim() || index + direction < 0 || index + direction >= groupRows.length}
                  aria-disabled={
                    saving || !!query.trim() || index + direction < 0 || index + direction >= groupRows.length
                  }
                  onClick={() => reorder(topic, direction)}
                  className="inline-flex size-7 items-center justify-center rounded text-gray-400 hover:text-gray-700 disabled:opacity-30"
                >
                  <Icon className="size-3.5" />
                </button>
              );
            })}
            <button
              type="button"
              title="수정"
              aria-label={`${topic.name} 수정`}
              disabled={saving}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded text-gray-400 hover:text-gray-700 focus-visible:outline-brand-500"
              onClick={() => open(topic)}
            >
              <Pencil className="size-3.5" />
            </button>
            <DeleteIconButton
              aria-label={`${topic.name} 삭제`}
              title="삭제"
              disabled={saving}
              className="size-7 disabled:opacity-100 @min-[640px]/data-table:size-8"
              onClick={() => open(topic, true)}
            />
          </div>
        ) : null,
    },
  ];

  return (
    <div className="min-w-0 space-y-4">
      <SegmentedTabs
        variant="brand"
        size="lg"
        items={groupOptions.map((item) => ({ ...item, disabled: saving }))}
        value={activeGroup}
        onValueChange={(value) => {
          setActiveGroup(value);
          setQuery("");
          highlightMove(null);
        }}
        className="-mt-2 w-max"
        tabClassName="disabled:opacity-100"
      />
      <ListBoard className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
          <h3 className="flex min-h-10 items-center gap-2 text-sm font-bold text-gray-900">
            앱 메뉴{state && <span className="font-normal text-gray-500 tabular-nums">{groupRows.length}</span>}
          </h3>
          <div className="ml-auto flex max-w-full items-center gap-2">
            <div className="w-60 min-w-0">
              <ListSearchInput
                aria-label="앱 메뉴 검색"
                placeholder="메뉴명 검색"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            {state?.can_manage && (
              <Button
                variant="brand"
                size="filter"
                disabled={saving}
                className="disabled:opacity-100"
                onClick={() => open(null)}
              >
                <Plus className="size-4" />
                추가
              </Button>
            )}
          </div>
        </div>
        {error && (
          <div className="p-4">
            <ActionErrorBanner message={error} />
          </div>
        )}
        {(state || !error) && (
          <DataTable
            variant="embedded"
            stickyHeader
            hideFooterSummary
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            getRowClassName={(row) =>
              "transition-colors duration-500 motion-reduce:transition-none " +
              (row.id === highlightedId ? "bg-emerald-50/90 hover:bg-emerald-50/90" : "hover:bg-gray-50")
            }
            loading={!state && !error}
            loadingVariant="spinner"
            loadingLabel="앱 메뉴 불러오는 중"
            emptyText="등록된 앱 메뉴가 없습니다."
            tableClassName="w-full table-fixed"
          />
        )}
      </ListBoard>
      <Modal
        className="m-4 max-w-2xl"
        isOpen={!!dialog}
        onClose={() => {
          if (!saving) setDialog(null);
        }}
      >
        <ModalPanel className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <ModalHeader>
            <ModalTitle>
              {dialog?.deleting ? "앱 메뉴 삭제" : dialog?.topic ? "앱 메뉴 수정" : "앱 메뉴 등록"}
            </ModalTitle>
          </ModalHeader>
          <ModalBody className="min-h-0 overflow-y-auto">
            <ActionErrorBanner message={modalError} />
            {dialog?.deleting ? (
              <p className="text-sm text-gray-600">
                ‘{dialog.topic?.name}’을 삭제합니다. 연결된 분류나 콘텐츠가 있으면 삭제되지 않습니다.
              </p>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="topic-name">
                      메뉴명<span className="text-error-500">*</span>
                    </Label>
                    <InputField
                      id="topic-name"
                      value={name}
                      maxLength={120}
                      disabled={saving || !state?.can_manage}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </div>
                  <div>
                    <Label>구분</Label>
                    <Select
                      value={group}
                      options={groupOptions}
                      onChange={setGroup}
                      disabled={saving || !state?.can_manage}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Label className="mb-0">이 메뉴에서 보여줄 분류</Label>
                      <HelpPopover label="표시할 분류 안내">
                        선택한 분류와 모든 하위 분류를 포함합니다. 나중에 추가한 하위 분류도 자동 포함됩니다. 상위 분류
                        선택을 해제한 뒤 개별 하위 분류를 선택할 수 있습니다. 이름만 같다고 자동 연결되지는 않습니다.
                      </HelpPopover>
                    </div>
                    <span className="shrink-0 text-xs text-gray-500">
                      포함 {Array.from(includedIds).filter((id) => !hiddenCategoryIds.has(id)).length}개
                    </span>
                  </div>
                  <div className="mb-3 grid grid-cols-[140px_minmax(0,1fr)] gap-2">
                    <Select value={domain} options={domains} onChange={setDomain} />
                    <ListSearchInput
                      aria-label="업무 분류 검색"
                      placeholder="카테고리명 검색"
                      value={categoryQuery}
                      onChange={(event) => setCategoryQuery(event.target.value)}
                    />
                  </div>
                  <div className="max-h-72 overflow-y-auto border-y border-gray-200">
                    <div className="flex items-center justify-between border-b border-gray-200 bg-white px-3 py-2">
                      <FormCheckbox
                        size="sm"
                        label="검색 결과 전체 선택"
                        labelClassName="text-xs text-gray-600"
                        checked={categories.length > 0 && categories.every((row) => includedIds.has(row.id))}
                        indeterminate={
                          categories.some((row) => includedIds.has(row.id)) &&
                          !categories.every((row) => includedIds.has(row.id))
                        }
                        disabled={saving || !state?.can_manage || !selectableCategories.length}
                        onChange={(checked) => selectCategories(selectableCategories, checked)}
                      />
                      <span className="text-xs text-gray-400">{categories.length}개</span>
                    </div>
                    {categories.map((row) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between gap-2 border-b border-gray-100 px-3 py-2.5 last:border-0"
                      >
                        <FormCheckbox
                          size="sm"
                          label={row.full_path}
                          labelClassName="text-xs text-gray-700"
                          checked={includedIds.has(row.id)}
                          disabled={saving || !state?.can_manage || inheritedIds.has(row.id)}
                          onChange={(checked) => selectCategories([row], checked)}
                        />
                        <span className="shrink-0 text-[11px] text-gray-400">
                          {inheritedIds.has(row.id)
                            ? "하위 자동 포함"
                            : row.status !== "ACTIVE"
                              ? "등록 중지"
                              : row.group_code === "SURGERY"
                                ? "성형"
                                : row.group_code === "TREATMENT"
                                  ? "쁘띠"
                                  : ""}
                        </span>
                      </div>
                    ))}
                    {!categories.length && (
                      <p className="py-12 text-center text-xs text-gray-400">검색 결과가 없습니다.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" size="filter" disabled={saving} onClick={() => setDialog(null)}>
              닫기
            </Button>
            {state?.can_manage && (
              <Button variant="brand" size="filter" disabled={saving || (!dialog?.deleting && !changed)} onClick={save}>
                {saving ? "저장 중" : dialog?.deleting ? "삭제" : "저장"}
              </Button>
            )}
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </div>
  );
}
