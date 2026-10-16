"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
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
  Plus,
  Search,
  SegmentedTabs,
  Select,
  SpinnerBlock,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { apiErrorMessage } from "@/lib/common/exposure";
import { categoryWorkspaces, type CategorySection } from "@/lib/category-management/workspaces";
import type { CategoryManagementState, CategoryMutation, ManagedCategory } from "@/lib/category-management/types";
import { categoryAncestors, includedCategoryIds } from "@/lib/category-management/hierarchy";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { CategoryTopicPanel } from "./CategoryTopicPanel";
import { CategoryTable } from "./CategoryTable";
import { useCategoryMoveHighlight } from "./useCategoryMoveHighlight";

const groups = [
  { value: "SURGERY", label: "성형" },
  { value: "TREATMENT", label: "쁘띠" },
  { value: "PROMOTION", label: "기획전" },
];
type Dialog =
  | { type: "create"; parent: ManagedCategory | null }
  | { type: "edit"; row: ManagedCategory }
  | { type: "confirm"; title: string; message: string; payload: CategoryMutation };

export function CategoryManagementPage() {
  const [workspaceId, setWorkspaceId] = React.useState("hospital");
  const [sectionId, setSectionId] = React.useState("department");
  const [busy, setBusy] = React.useState(false);
  const [view, setView] = React.useState("categories");
  const workspace = categoryWorkspaces.find((item) => item.id === workspaceId);
  const section = workspace?.sections.find((item) => item.id === sectionId) ?? workspace?.sections[0];
  return (
    <div className="@container/category-page min-w-0 space-y-4">
      <div className="space-y-2">
        <SegmentedTabs
          variant="brand"
          size="lg"
          items={[
            { value: "categories", label: "카테고리 관리", disabled: busy },
            { value: "app-menus", label: "앱 메뉴 관리", disabled: busy },
          ]}
          value={view}
          onValueChange={setView}
          className="w-max"
          tabClassName="disabled:opacity-100"
        />
        {view === "categories" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="w-full min-w-0">
                <SegmentedTabs
                  variant="brand"
                  size="lg"
                  items={categoryWorkspaces.map((item) => ({ value: item.id, label: item.label, disabled: busy }))}
                  value={workspaceId}
                  onValueChange={(value) => {
                    setWorkspaceId(value);
                    setSectionId(categoryWorkspaces.find((item) => item.id === value)?.sections[0].id ?? "");
                  }}
                  className="w-full max-w-[700px] @max-[700px]/category-page:flex @max-[700px]/category-page:h-auto @max-[700px]/category-page:w-fit @max-[700px]/category-page:flex-wrap"
                  tabClassName="min-w-0 disabled:opacity-100 @max-[700px]/category-page:h-8.5 @max-[700px]/category-page:w-24"
                />
              </div>
            </div>
            {workspace && section && workspace.sections.length > 1 && (
              <div className="min-w-0">
                <SegmentedTabs
                  variant="brand"
                  size="lg"
                  items={workspace.sections.map((item) => ({ value: item.id, label: item.label, disabled: busy }))}
                  value={section.id}
                  onValueChange={setSectionId}
                  className="w-max"
                  tabClassName="disabled:opacity-100"
                />
              </div>
            )}
          </div>
        )}
      </div>
      {view === "app-menus" ? (
        <CategoryTopicPanel onBusyChange={setBusy} />
      ) : workspace && section ? (
        <CategoryBoard key={workspaceId + ":" + section.id} section={section} onBusyChange={setBusy} />
      ) : null}
    </div>
  );
}

function CategoryBoard({ section, onBusyChange }: { section: CategorySection; onBusyChange: (busy: boolean) => void }) {
  const [state, setState] = React.useState<CategoryManagementState | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [path, setPath] = React.useState<number[]>([]);
  const [query, setQuery] = React.useState("");
  const [dialog, setDialog] = React.useState<Dialog | null>(null);
  const [name, setName] = React.useState("");
  const [group, setGroup] = React.useState(section.group ?? "SURGERY");
  const [moveConfirmed, setMoveConfirmed] = React.useState(false);
  const [parentId, setParentId] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const savingRef = React.useRef(false);
  const [highlightedId, highlightMove] = useCategoryMoveHighlight();
  React.useEffect(() => {
    const controller = new AbortController();
    api
      .get<CategoryManagementState>("/categories/management", { domain: section.domain }, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
        setState(response.data);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(reason instanceof Error ? reason.message : "목록을 불러오지 못했습니다.");
      });
    return () => controller.abort();
  }, [section.domain]);
  const rows = state?.rows.filter((row) => !section.group || row.group_code === section.group) ?? [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const movingIds = dialog?.type === "edit" ? includedCategoryIds(rows, [dialog.row.id]) : new Set<number>();
  const moveChanged = dialog?.type === "edit" && !section.flat && parentId !== String(dialog.row.parent_id ?? "");
  const moveImpact =
    dialog?.type === "edit" && moveChanged
      ? (() => {
          const afterById = new Map(byId);
          afterById.set(dialog.row.id, { ...dialog.row, parent_id: parentId ? Number(parentId) : null });
          const counts = new Map<number, { added: number; removed: number }>();
          for (const id of movingIds) {
            const beforeRow = byId.get(id)!;
            const afterRow = afterById.get(id)!;
            const before = new Set([beforeRow, ...categoryAncestors(beforeRow, byId)].flatMap((row) => row.topic_ids));
            const after = new Set(
              [afterRow, ...categoryAncestors(afterRow, afterById)].flatMap((row) => row.topic_ids),
            );
            for (const topicId of new Set([...before, ...after])) {
              const count = counts.get(topicId) ?? { added: 0, removed: 0 };
              if (!before.has(topicId) && after.has(topicId)) count.added++;
              if (before.has(topicId) && !after.has(topicId)) count.removed++;
              if (count.added || count.removed) counts.set(topicId, count);
            }
          }
          return (state?.topics ?? [])
            .filter((topic) => counts.has(topic.id))
            .map((topic) => ({ ...topic, ...counts.get(topic.id)! }));
        })()
      : [];
  function open(next: Dialog) {
    if (savingRef.current) return;
    setDialog(next);
    setModalError(null);
    setName(next.type === "edit" ? next.row.name : "");
    const current = next.type === "create" ? next.parent : next.type === "confirm" ? null : next.row;
    setMoveConfirmed(false);
    setGroup(current?.group_code ?? section.group ?? "SURGERY");
    setParentId(current?.parent_id ? String(current.parent_id) : "");
  }
  function select(row: ManagedCategory) {
    const ids = [row.id];
    let parent = row.parent_id ? byId.get(row.parent_id) : undefined;
    while (parent) {
      ids.unshift(parent.id);
      parent = parent.parent_id ? byId.get(parent.parent_id) : undefined;
    }
    setPath(ids);
  }
  async function mutate(
    payload: CategoryMutation,
    inModal = false,
    optimisticRows?: ManagedCategory[],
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
      const response = await api.post<CategoryManagementState>("/categories/management", {
        domain: section.domain,
        version: state.version,
        ...payload,
      });
      if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
      setState(response.data);
      if (movedId !== undefined) highlightMove(movedId);
      setDialog(null);
      if (payload.operation === "move" && payload.id !== undefined) {
        const nextById = new Map(response.data.rows.map((row) => [row.id, row]));
        const moved = nextById.get(payload.id);
        if (moved)
          setPath([
            ...categoryAncestors(moved, nextById)
              .reverse()
              .map((row) => row.id),
            moved.id,
          ]);
      } else {
        setPath((value) => value.filter((id) => response.data.rows.some((row) => row.id === id)));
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
  function submit() {
    if (!dialog) return;
    if (dialog.type === "confirm") {
      void mutate(dialog.payload, true);
      return;
    }
    if (!name.trim() || name.trim().length > 120 || name.includes(">")) {
      setModalError("카테고리명은 > 기호 없이 1~120자로 입력해 주세요.");
      return;
    }
    if (moveChanged && !moveConfirmed) return;
    void mutate(
      dialog.type === "create"
        ? {
            operation: "create",
            name: name.trim(),
            group_code: section.usage ? group : null,
            parent_id: dialog.parent?.id ?? null,
          }
        : moveChanged
          ? {
              operation: "move",
              id: dialog.row.id,
              name: name.trim(),
              parent_id: parentId ? Number(parentId) : null,
              confirm_move: true,
            }
          : { operation: "update", id: dialog.row.id, name: name.trim() },
      true,
      undefined,
      dialog.type === "edit" && moveChanged ? dialog.row.id : undefined,
    );
  }
  function reorder(siblings: ManagedCategory[], fromId: number, toId: number) {
    if (!state || savingRef.current) return;
    const fromRow = byId.get(fromId),
      toRow = byId.get(toId);
    if (
      !fromRow ||
      !toRow ||
      fromId === toId ||
      fromRow.parent_id !== toRow.parent_id ||
      fromRow.group_code !== toRow.group_code
    )
      return;
    const ids = siblings.filter((row) => row.group_code === fromRow.group_code).map((row) => row.id);
    const from = ids.indexOf(fromId),
      to = ids.indexOf(toId);
    ids.splice(from, 1);
    ids.splice(to, 0, fromId);
    const positions = new Map(ids.map((id, index) => [id, index]));
    void mutate(
      { operation: "reorder", ids },
      false,
      state.rows.map((row) => (positions.has(row.id) ? { ...row, sort_order: positions.get(row.id)! } : row)),
      fromId,
    );
  }
  const tableProps = {
    hierarchical: !section.flat,
    saving,
    highlightedId,
    canManage: state?.can_manage ?? false,
    canStatus: state?.can_status ?? false,
    onEdit: (row: ManagedCategory) => open({ type: "edit", row }),
    onSelect: select,
    onStatusChange: (row: ManagedCategory, checked: boolean) =>
      void mutate({ operation: "update", id: row.id, status: checked ? "ACTIVE" : "INACTIVE" }),
    onDelete: (row: ManagedCategory) =>
      open({
        type: "confirm",
        title: "카테고리 삭제",
        message: `‘${row.name}’을 이 업무에서 삭제합니다. 연결된 데이터가 있으면 삭제되지 않습니다.`,
        payload: { operation: "delete", id: row.id },
      }),
    onReorder: reorder,
  };
  return (
    <div className="@container/category-board min-w-0 rounded-lg border border-gray-200 bg-white" aria-busy={saving}>
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${
          !state || error || (!section.flat && !query.trim()) ? "border-b border-gray-200" : ""
        }`}
      >
        <div className="min-w-0">
          <h3 className="flex min-h-10 items-center gap-2 text-sm font-bold text-gray-900">
            {section.label}
            {state && <span className="font-normal text-gray-500 tabular-nums">{rows.length}</span>}
          </h3>
        </div>
        <div className="ml-auto flex max-w-full items-center gap-2">
          <div className="relative w-60 min-w-0">
            <Search className="pointer-events-none absolute top-2 left-3 size-4 text-gray-400" />
            <InputField
              aria-label="카테고리 검색"
              placeholder="카테고리명 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          {section.flat && state?.can_manage && (
            <Button
              variant="brand"
              size="filter"
              disabled={saving}
              className="disabled:opacity-100"
              onClick={() => open({ type: "create", parent: null })}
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
      {!state && !error && <SpinnerBlock className="py-16" label="카테고리 불러오는 중" />}
      {state &&
        (query.trim() ? (
          <CategoryTable
            {...tableProps}
            showPath
            rows={rows.filter((row) => row.full_path.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))}
            selectedId={path.at(-1)}
            onSelect={(row) => {
              select(row);
              setQuery("");
            }}
            emptyText="검색 결과가 없습니다."
          />
        ) : (
          <div
            className={
              section.flat
                ? ""
                : "grid grid-cols-1 divide-y divide-gray-200 @min-[1100px]/category-board:grid-cols-3 @min-[1100px]/category-board:divide-x @min-[1100px]/category-board:divide-y-0"
            }
          >
            {(section.flat ? [0] : [0, 1, 2]).map((level) => {
              const parent = level ? byId.get(path[level - 1]) : null;
              const siblings = rows
                .filter((row) => (level === 0 ? row.parent_id === null : !!parent && row.parent_id === parent.id))
                .sort(
                  (a, b) =>
                    (a.group_code ?? "").localeCompare(b.group_code ?? "") ||
                    a.sort_order - b.sort_order ||
                    a.id - b.id,
                );
              return (
                <section key={level} className="min-w-0">
                  {!section.flat && (
                    <header className="flex min-h-12 items-center justify-between px-3 py-2">
                      <h3 className="text-xs font-medium text-gray-700">
                        {["대분류", "중분류", "소분류"][level]}{" "}
                        <span className="ml-1 font-normal text-gray-400">{siblings.length}</span>
                      </h3>
                      {state.can_manage && (
                        <Button
                          variant="brand"
                          size="filter"
                          disabled={saving || (level > 0 && !parent)}
                          className={level === 0 || parent ? "disabled:opacity-100" : undefined}
                          onClick={() => open({ type: "create", parent: parent ?? null })}
                        >
                          <Plus className="size-4" />
                          추가
                        </Button>
                      )}
                    </header>
                  )}
                  <CategoryTable
                    {...tableProps}
                    rows={siblings}
                    selectedId={path[level]}
                    emptyText={level && !parent ? "상위 분류를 선택해 주세요." : "등록된 분류가 없습니다."}
                  />
                </section>
              );
            })}
          </div>
        ))}
      <Modal
        className="m-4 max-w-xl"
        isOpen={!!dialog}
        onClose={() => {
          if (!saving) setDialog(null);
        }}
      >
        <ModalPanel className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <ModalHeader>
            <ModalTitle>
              {dialog?.type === "create"
                ? "카테고리 등록"
                : dialog?.type === "edit"
                  ? "카테고리 수정"
                  : dialog?.type === "confirm"
                    ? dialog.title
                    : ""}
            </ModalTitle>
          </ModalHeader>
          <ModalBody className="min-h-0 overflow-y-auto">
            <ActionErrorBanner message={modalError} />
            {dialog?.type === "confirm" ? (
              <p className="text-sm leading-6 text-gray-600">{dialog.message}</p>
            ) : (
              <div className="space-y-5">
                {dialog?.type === "edit" && !section.flat && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="category-parent" className="mb-0">
                        상위 분류
                      </Label>
                      <HelpPopover label="상위 분류 이동 안내">
                        부모 분류에 따라 앱 메뉴에 포함되는 범위가 달라집니다. 이 분류에 직접 연결한 앱 메뉴는
                        유지됩니다. 콘텐츠·가격·예약이 연결된 분류는 이동할 수 없습니다.
                      </HelpPopover>
                    </div>
                    <Select
                      id="category-parent"
                      showPlaceholderOption={false}
                      value={parentId}
                      onChange={(value) => {
                        setParentId(value);
                        setMoveConfirmed(false);
                      }}
                      disabled={saving || !state?.can_manage}
                      options={[
                        { value: "", label: "없음 (대분류)" },
                        ...rows
                          .filter(
                            (row) =>
                              !movingIds.has(row.id) && row.depth < 3 && row.group_code === dialog.row.group_code,
                          )
                          .map((row) => ({ value: String(row.id), label: row.full_path })),
                      ]}
                    />
                    {moveChanged && (
                      <div className="space-y-3 pt-3 text-xs text-gray-600">
                        <p>이동할 분류 {movingIds.size}개</p>
                        {moveImpact.length ? (
                          moveImpact.map((topic) => (
                            <p key={topic.id}>
                              {topic.name}: {topic.added > 0 && `${topic.added}개 추가`}
                              {topic.added > 0 && topic.removed > 0 && " · "}
                              {topic.removed > 0 && `${topic.removed}개 제외`}
                            </p>
                          ))
                        ) : (
                          <p>앱 메뉴에서 조회할 분류는 변경되지 않습니다.</p>
                        )}
                        <FormCheckbox
                          size="sm"
                          label="상위 분류 이동과 앱 메뉴 영향을 확인했습니다."
                          labelClassName="text-xs text-gray-700"
                          checked={moveConfirmed}
                          onChange={setMoveConfirmed}
                          disabled={saving}
                        />
                      </div>
                    )}
                  </div>
                )}
                <div>
                  <Label htmlFor="category-name">
                    카테고리명<span className="text-error-500">*</span>
                  </Label>
                  <InputField
                    id="category-name"
                    value={name}
                    maxLength={120}
                    disabled={saving || !state?.can_manage}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                {dialog?.type === "create" && section.usage && !section.group && !dialog.parent && (
                  <div>
                    <Label>구분</Label>
                    <Select
                      value={group}
                      options={groups.filter((option) => option.value !== "PROMOTION")}
                      onChange={setGroup}
                      disabled={saving}
                    />
                  </div>
                )}
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setDialog(null)}>
              닫기
            </Button>
            {state?.can_manage && (
              <Button
                variant="brand"
                size="filter"
                disabled={saving || (moveChanged && !moveConfirmed)}
                onClick={submit}
              >
                {saving ? "저장 중" : dialog?.type === "create" ? "등록" : "저장"}
              </Button>
            )}
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </div>
  );
}
