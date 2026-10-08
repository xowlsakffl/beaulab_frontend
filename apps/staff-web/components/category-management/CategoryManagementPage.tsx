"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  ArrowDown,
  ArrowUp,
  Button,
  ChevronRight,
  FormCheckbox,
  GripVertical,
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
  Search,
  Select,
  SegmentedTabs,
  Settings,
  SpinnerBlock,
  Switch,
  Trash2,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { categoryWorkspaces } from "@/lib/category-management/workspaces";
import type { CategoryManagementState, CategoryMutation, ManagedCategory } from "@/lib/category-management/types";

type Dialog =
  | { type: "create"; parent: ManagedCategory | null }
  | { type: "edit" | "global"; row: ManagedCategory }
  | { type: "confirm"; title: string; description: string; payload: CategoryMutation };
const groups = [
  { value: "SURGERY", label: "성형" },
  { value: "TREATMENT", label: "쁘띠" },
  { value: "PROMOTION", label: "기획전" },
];
const iconClass =
  "inline-flex size-8 shrink-0 items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-brand-500 disabled:cursor-default disabled:opacity-30";
const errorMessage = (reason: unknown) => (reason instanceof Error ? reason.message : "요청을 처리하지 못했습니다.");

export function CategoryManagementPage() {
  const [workspaceId, setWorkspaceId] = React.useState("hospital");
  const [sectionId, setSectionId] = React.useState("department");
  const workspace = categoryWorkspaces.find((item) => item.id === workspaceId)!;
  const section = workspace.sections.find((item) => item.id === sectionId) ?? workspace.sections[0];
  const { domain, usage, group } = section;
  const [state, setState] = React.useState<CategoryManagementState | null>(null);
  const [path, setPath] = React.useState<number[]>([]);
  const [query, setQuery] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [revision, setRevision] = React.useState(0);
  const [saving, setSaving] = React.useState(false);
  const savingRef = React.useRef(false);
  const [dialog, setDialog] = React.useState<Dialog | null>(null);
  const [name, setName] = React.useState("");
  const [nameError, setNameError] = React.useState<string | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [createMode, setCreateMode] = React.useState("new");
  const [existingId, setExistingId] = React.useState("");
  const [newGroup, setNewGroup] = React.useState("SURGERY");
  const [confirmed, setConfirmed] = React.useState(false);
  const [globalActive, setGlobalActive] = React.useState(true);
  const [dragId, setDragId] = React.useState<number | null>(null);
  const { showAlert } = useGlobalAlert();

  React.useEffect(() => {
    const controller = new AbortController();
    setState(null);
    setError(null);
    api
      .get<CategoryManagementState>("/categories/management", { domain }, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(response.error.message);
        setState(response.data);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(errorMessage(reason));
      });
    return () => controller.abort();
  }, [domain, revision]);

  const displayName = (row: ManagedCategory) => (usage ? row.usages[usage].name : row.name);
  const displayPath = (row: ManagedCategory) => (usage ? row.usages[usage].full_path : row.full_path);
  const rows =
    state?.rows.filter((row) => (!usage || row.usages[usage].eligible) && (!group || row.group_code === group)) ?? [];
  const byId = new Map(state?.rows.map((row) => [row.id, row]) ?? []);
  const selected = byId.get(path.at(-1) ?? 0);
  const matches = rows.filter(
    (row) =>
      (!section.flat || row.parent_id === null) &&
      (displayPath(row) + " " + row.full_path + " " + row.code)
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
  );
  const existing =
    dialog?.type === "create" && usage
      ? rows.filter(
          (row) =>
            row.parent_id === (dialog.parent?.id ?? null) &&
            !row.usages[usage].enabled &&
            row.active &&
            row.usages[usage].parent_enabled,
        )
      : [];

  function resetSelection() {
    setPath([]);
    setQuery("");
    setError(null);
    setDialog(null);
  }
  function select(row: ManagedCategory) {
    const ids = [row.id];
    let parent = row.parent_id ? byId.get(row.parent_id) : null;
    while (parent) {
      ids.unshift(parent.id);
      parent = parent.parent_id ? byId.get(parent.parent_id) : null;
    }
    setPath(ids);
  }
  function open(next: Dialog) {
    setName(
      next.type === "edit"
        ? usage
          ? (next.row.usages[usage].display_name ?? "")
          : next.row.name
        : next.type === "global"
          ? next.row.name
          : "",
    );
    setGlobalActive(next.type === "global" ? next.row.status === "ACTIVE" : true);
    setNewGroup(group ?? (next.type === "create" ? next.parent?.group_code : null) ?? "SURGERY");
    setCreateMode("new");
    setExistingId("");
    setConfirmed(false);
    setNameError(null);
    setModalError(null);
    setDialog(next);
  }
  async function mutate(payload: CategoryMutation, modal = false) {
    if (!state || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    setModalError(null);
    try {
      const response = await api.post<CategoryManagementState>("/categories/management", {
        domain,
        version: state.version,
        ...payload,
      });
      if (!isApiSuccess(response)) throw new Error(response.error.message);
      setState(response.data);
      setPath((ids) => ids.filter((id) => response.data.rows.some((row) => row.id === id)));
      setDialog(null);
      showAlert({ variant: "success", title: "카테고리 저장", message: "변경사항을 저장했습니다." });
    } catch (reason) {
      if (modal) setModalError(errorMessage(reason));
      else setError(errorMessage(reason));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }
  function saveForm() {
    if (!dialog) return;
    if (dialog.type === "confirm") {
      void mutate(dialog.payload, true);
      return;
    }
    if (dialog.type === "create" && createMode === "existing") {
      if (!existingId) {
        setNameError("연결할 분류를 선택해 주세요.");
        return;
      }
      void mutate({ operation: "usage", id: Number(existingId), usage, enabled: true, visible: true }, true);
      return;
    }
    const localLabel = dialog.type === "edit" && !!usage;
    if ((!localLabel && !name.trim()) || name.trim().length > 120 || name.includes(">")) {
      setNameError("카테고리명은 > 기호 없이 1~120자로 입력해 주세요.");
      return;
    }
    if (dialog.type === "global" && !confirmed) {
      setModalError("공통 변경의 영향 범위를 확인해 주세요.");
      return;
    }
    if (dialog.type === "create") {
      void mutate(
        {
          operation: "create",
          name: name.trim(),
          parent_id: dialog.parent?.id ?? null,
          group_code: usage ? newGroup : null,
          usages: usage ? [usage] : [],
        },
        true,
      );
    } else if (localLabel) {
      void mutate({ operation: "label", id: dialog.row.id, usage, display_name: name.trim() || null }, true);
    } else {
      const payload: CategoryMutation = { operation: "update", id: dialog.row.id, name: name.trim() };
      if (dialog.type === "global") {
        payload.confirm_global = true;
        if (globalActive !== (dialog.row.status === "ACTIVE")) payload.status = globalActive ? "ACTIVE" : "INACTIVE";
      }
      void mutate(payload, true);
    }
  }
  function changeState(row: ManagedCategory, value: string) {
    open({
      type: "confirm",
      title: "사용 설정 변경",
      description: usage
        ? workspace.label + "의 ‘" + displayName(row) + "’ 및 하위 분류에만 적용합니다. 기존 콘텐츠 연결은 유지됩니다."
        : "‘" + row.name + "’의 사용 상태를 변경합니다. 기존 데이터의 선택값은 유지됩니다.",
      payload: usage
        ? { operation: "usage", id: row.id, usage, enabled: value !== "disabled", visible: value === "visible" }
        : { operation: "update", id: row.id, status: value === "disabled" ? "INACTIVE" : "ACTIVE" },
    });
  }
  function reorder(siblings: ManagedCategory[], from: number, to: number) {
    if (
      from === to ||
      from < 0 ||
      to < 0 ||
      to >= siblings.length ||
      siblings[to].group_code !== siblings[from].group_code
    )
      return;
    const ids = siblings.filter((row) => row.group_code === siblings[from].group_code).map((row) => row.id);
    const old = ids.indexOf(siblings[from].id);
    const target = ids.indexOf(siblings[to].id);
    const [id] = ids.splice(old, 1);
    ids.splice(target, 0, id);
    void mutate({ operation: "reorder", ids, ...(usage ? { usage } : {}) });
  }

  return (
    <div className="flex min-w-0 flex-col gap-6 lg:flex-row">
      <nav
        aria-label="카테고리 업무"
        className="flex shrink-0 flex-wrap gap-1 border-b border-gray-200 pb-3 lg:w-44 lg:flex-col lg:border-r lg:border-b-0 lg:pr-4 lg:pb-0"
      >
        {categoryWorkspaces.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={saving}
            aria-current={item.id === workspaceId ? "page" : undefined}
            className={
              "flex min-h-11 items-center justify-between gap-3 rounded-md px-3 text-left text-sm font-medium disabled:opacity-50 " +
              (item.id === workspaceId ? "bg-brand-50 text-brand-500" : "text-gray-600 hover:bg-gray-50")
            }
            onClick={() => {
              setWorkspaceId(item.id);
              setSectionId(item.sections[0].id);
              resetSelection();
            }}
          >
            {item.label}
            <ChevronRight className="size-4" />
          </button>
        ))}
      </nav>
      <div className="min-w-0 flex-1 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {workspace.sections.length > 1 ? (
            <SegmentedTabs
              variant="buttons"
              items={workspace.sections.map((item) => ({ value: item.id, label: item.label, disabled: saving }))}
              value={section.id}
              onValueChange={(value) => {
                setSectionId(value);
                resetSelection();
              }}
              className="w-fit max-w-full"
              tabClassName="h-10 min-w-[100px] border px-5"
              activeTabClassName="border-brand-500"
              inactiveTabClassName="border-gray-300 bg-white hover:bg-gray-50"
            />
          ) : (
            <h2 className="text-base font-semibold text-gray-900">{section.label}</h2>
          )}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-gray-400" />
            <InputField
              aria-label="카테고리 검색"
              placeholder="카테고리 검색"
              value={query}
              className="pl-10"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 text-sm text-error-500">
            <span>{error}</span>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setRevision((v) => v + 1)}>
              목록 갱신
            </Button>
          </div>
        )}
        {!state && !error && <SpinnerBlock className="py-16" label="카테고리 불러오는 중" />}
        {state && (
          <>
            <div className="flex min-h-6 flex-wrap items-center gap-2 text-sm text-gray-500" aria-live="polite">
              {!section.flat && selected ? (
                path.map((id, index) => (
                  <React.Fragment key={id}>
                    {index > 0 && <ChevronRight className="size-3.5" />}
                    <span>{displayName(byId.get(id)!)}</span>
                  </React.Fragment>
                ))
              ) : (
                <span>
                  전체{" "}
                  <strong className="font-semibold text-gray-800">
                    {(section.flat ? rows.filter((r) => r.parent_id === null) : rows).length.toLocaleString()}
                  </strong>
                  개
                </span>
              )}
            </div>
            {query.trim() ? (
              <div className="divide-y divide-gray-100 border-y border-gray-200">
                {matches.length ? (
                  matches.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left text-sm hover:bg-gray-50"
                      onClick={() => {
                        if (section.flat) open({ type: "edit", row });
                        else {
                          select(row);
                          setQuery("");
                        }
                      }}
                    >
                      <span>{displayPath(row)}</span>
                      <ChevronRight className="size-4" />
                    </button>
                  ))
                ) : (
                  <p className="py-16 text-center text-sm text-gray-400">검색 결과가 없습니다.</p>
                )}
              </div>
            ) : (
              <div
                className={
                  "grid grid-cols-1 border-y border-gray-200 " +
                  (section.flat ? "" : "xl:grid-cols-3 xl:divide-x xl:divide-gray-200")
                }
              >
                {(section.flat ? [0] : [0, 1, 2]).map((level) => {
                  const parent = level ? byId.get(path[level - 1]) : null;
                  const siblings = rows
                    .filter((row) => (level === 0 ? row.parent_id === null : !!parent && row.parent_id === parent.id))
                    .sort(
                      (a, b) =>
                        (usage
                          ? a.usages[usage].sort_order - b.usages[usage].sort_order
                          : a.sort_order - b.sort_order) || a.id - b.id,
                    );
                  const canOrder = state.can_manage && !saving;
                  const title = section.flat ? section.label : ["대분류", "중분류", "소분류"][level];
                  return (
                    <section key={level} className="min-w-0" aria-label={title}>
                      <header className="flex h-14 items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-4">
                        <h3 className="text-sm font-medium text-gray-700">
                          {title}
                          <span className="ml-2 text-xs font-normal text-gray-400">{siblings.length}개</span>
                        </h3>
                        {state.can_manage && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 px-2.5"
                            disabled={saving || (level > 0 && !parent) || (!!usage && !state.can_status)}
                            onClick={() => open({ type: "create", parent: parent ?? null })}
                          >
                            <Plus className="size-3.5" />
                            추가
                          </Button>
                        )}
                      </header>
                      <div className="custom-scrollbar max-h-[600px] min-h-[360px] overflow-y-auto p-2">
                        {!siblings.length && (
                          <p className="px-4 py-12 text-center text-sm text-gray-400">
                            {level > 0 && !parent ? "상위 분류를 선택해 주세요." : "등록된 분류가 없습니다."}
                          </p>
                        )}
                        {siblings.map((row, index) => {
                          const local = usage ? row.usages[usage] : null;
                          const usable = local ? local.enabled : row.active;
                          const value = local
                            ? !local.own_enabled
                              ? "disabled"
                              : local.own_visible
                                ? "visible"
                                : "hidden"
                            : row.status === "ACTIVE"
                              ? "visible"
                              : "disabled";
                          return (
                            <div
                              key={row.id}
                              className={
                                "group mb-1 flex min-h-18 flex-wrap items-center gap-2 rounded-md border px-2 py-2 " +
                                (path[level] === row.id
                                  ? "border-brand-200 bg-brand-50"
                                  : "border-transparent hover:bg-gray-50") +
                                (dragId === row.id ? " opacity-50" : "")
                              }
                              onDragOver={(event) => {
                                if (
                                  canOrder &&
                                  siblings.some((item) => item.id === dragId && item.group_code === row.group_code)
                                )
                                  event.preventDefault();
                              }}
                              onDrop={(event) => {
                                event.preventDefault();
                                if (canOrder)
                                  reorder(
                                    siblings,
                                    siblings.findIndex((item) => item.id === dragId),
                                    index,
                                  );
                                setDragId(null);
                              }}
                            >
                              <div className="flex shrink-0 flex-col items-center">
                                <button
                                  type="button"
                                  className={iconClass + " cursor-grab active:cursor-grabbing"}
                                  draggable={canOrder}
                                  disabled={!canOrder}
                                  title="잡아서 순서 이동"
                                  aria-label={displayName(row) + " 순서 이동"}
                                  onDragStart={() => setDragId(row.id)}
                                  onDragEnd={() => setDragId(null)}
                                >
                                  <GripVertical className="size-4" />
                                </button>
                                <div className="flex h-4 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                                  <button
                                    type="button"
                                    className="text-gray-400 disabled:opacity-30"
                                    title="위로"
                                    aria-label={displayName(row) + " 위로"}
                                    disabled={
                                      !canOrder || index === 0 || siblings[index - 1]?.group_code !== row.group_code
                                    }
                                    onClick={() => reorder(siblings, index, index - 1)}
                                  >
                                    <ArrowUp className="size-3" />
                                  </button>
                                  <button
                                    type="button"
                                    className="text-gray-400 disabled:opacity-30"
                                    title="아래로"
                                    aria-label={displayName(row) + " 아래로"}
                                    disabled={
                                      !canOrder ||
                                      index === siblings.length - 1 ||
                                      siblings[index + 1]?.group_code !== row.group_code
                                    }
                                    onClick={() => reorder(siblings, index, index + 1)}
                                  >
                                    <ArrowDown className="size-3" />
                                  </button>
                                </div>
                              </div>
                              <button
                                type="button"
                                className="min-w-0 flex-1 py-1 text-left"
                                onClick={() => (section.flat ? open({ type: "edit", row }) : select(row))}
                              >
                                <span
                                  className={
                                    "block text-sm font-medium break-words " +
                                    (usable ? "text-gray-800" : "text-gray-400")
                                  }
                                >
                                  {displayName(row)}
                                </span>
                                <span className="mt-1 block text-xs text-gray-400">
                                  {!section.flat && rows.some((item) => item.parent_id === row.id)
                                    ? "하위 " + rows.filter((item) => item.parent_id === row.id).length + "개 · "
                                    : ""}
                                  직접 연결 {row.assignment_count}개
                                  {!usable ? " · 사용 중지" : local && section.menu && !local.visible ? " · 숨김" : ""}
                                </span>
                                {local &&
                                  (!row.active || !local.parent_enabled || (section.menu && !local.parent_visible)) && (
                                    <span className="mt-1 block text-xs text-gray-400">
                                      공통 원본·상위 분류 설정 적용 중
                                    </span>
                                  )}
                              </button>
                              <div
                                className={
                                  "flex shrink-0 items-center gap-1 " +
                                  (section.flat ? "max-sm:w-full max-sm:justify-end" : "w-full justify-end")
                                }
                              >
                                {section.menu ? (
                                  <div className="w-28">
                                    <Select
                                      aria-label={displayName(row) + " 상태"}
                                      value={value}
                                      options={[
                                        { value: "visible", label: "노출" },
                                        { value: "hidden", label: "숨김" },
                                        { value: "disabled", label: "사용 안 함" },
                                      ]}
                                      disabled={
                                        saving ||
                                        !state.can_status ||
                                        (!!local && (!row.active || !local.parent_enabled))
                                      }
                                      showPlaceholderOption={false}
                                      onChange={(v) => changeState(row, v)}
                                      className="h-8 py-1 text-xs"
                                    />
                                  </div>
                                ) : (
                                  <Switch
                                    checked={local ? local.own_enabled : row.status === "ACTIVE"}
                                    disabled={
                                      saving ||
                                      !state.can_status ||
                                      (!usage && !state.can_manage) ||
                                      (!!local && (!row.active || !local.parent_enabled))
                                    }
                                    ariaLabel={displayName(row) + " 사용"}
                                    onChange={(checked) => changeState(row, checked ? "visible" : "disabled")}
                                  />
                                )}
                                {state.can_manage && (
                                  <>
                                    <button
                                      type="button"
                                      className={iconClass}
                                      disabled={saving}
                                      title={usage ? "이 업무의 표시명 수정" : "수정"}
                                      aria-label={displayName(row) + " 수정"}
                                      onClick={() => open({ type: "edit", row })}
                                    >
                                      <Pencil className="size-4" />
                                    </button>
                                    {usage && (
                                      <button
                                        type="button"
                                        className={iconClass}
                                        disabled={saving}
                                        title="공통 원본 설정"
                                        aria-label={displayName(row) + " 공통 원본 설정"}
                                        onClick={() => open({ type: "global", row })}
                                      >
                                        <Settings className="size-4" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      className={iconClass + " hover:text-error-500"}
                                      disabled={saving}
                                      title="삭제"
                                      aria-label={displayName(row) + " 삭제"}
                                      onClick={() =>
                                        open({
                                          type: "confirm",
                                          title: "카테고리 삭제",
                                          description:
                                            "‘" +
                                            row.name +
                                            "’을 " +
                                            (usage ? "모든 업무에서 " : "") +
                                            "삭제합니다. 연결된 데이터나 하위 분류가 있으면 삭제할 수 없습니다. 현재 업무에서만 빼려면 사용 안 함으로 변경해 주세요.",
                                          payload: {
                                            operation: "delete",
                                            id: row.id,
                                            ...(usage ? { confirm_global: true } : {}),
                                          },
                                        })
                                      }
                                    >
                                      <Trash2 className="size-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
      <Modal
        isOpen={dialog !== null}
        onClose={() => {
          if (!saving) setDialog(null);
        }}
        className="mx-4 w-full max-w-lg"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>
              {dialog?.type === "confirm"
                ? dialog.title
                : dialog?.type === "create"
                  ? "카테고리 추가"
                  : dialog?.type === "global"
                    ? "공통 원본 설정"
                    : usage
                      ? "업무별 표시명 수정"
                      : "카테고리 수정"}
            </ModalTitle>
          </ModalHeader>
          <ModalBody>
            {dialog?.type === "confirm" ? (
              <p className="text-sm leading-6 text-gray-700">{dialog.description}</p>
            ) : (
              dialog && (
                <div className="space-y-5">
                  <p className="text-sm text-gray-500">
                    {workspace.label} · {section.label}
                    {dialog.type === "create" && dialog.parent ? " · " + displayPath(dialog.parent) : ""}
                  </p>
                  {dialog.type === "create" && usage && (
                    <SegmentedTabs
                      variant="buttons"
                      items={[
                        { value: "new", label: "새 분류" },
                        { value: "existing", label: "기존 분류 연결" },
                      ]}
                      value={createMode}
                      onValueChange={(v) => {
                        setCreateMode(v);
                        setNameError(null);
                      }}
                    />
                  )}
                  {dialog.type === "create" && createMode === "existing" ? (
                    <div>
                      <Label htmlFor="category-existing">기존 분류</Label>
                      <Select
                        id="category-existing"
                        options={existing.map((r) => ({ value: String(r.id), label: r.full_path }))}
                        value={existingId}
                        onChange={setExistingId}
                        placeholder="분류 선택"
                        disabled={saving}
                      />
                      {!existing.length && (
                        <p className="mt-2 text-sm text-gray-500">연결할 수 있는 미사용 분류가 없습니다.</p>
                      )}
                      {nameError && <p className="mt-2 text-xs text-error-500">{nameError}</p>}
                    </div>
                  ) : (
                    <>
                      {dialog.type === "create" && usage && !group && !dialog.parent && (
                        <div>
                          <Label htmlFor="category-group">분류 구분</Label>
                          <Select
                            id="category-group"
                            options={groups.filter((g) => g.value !== "PROMOTION")}
                            value={newGroup}
                            onChange={setNewGroup}
                            showPlaceholderOption={false}
                            disabled={saving}
                          />
                        </div>
                      )}
                      {dialog.type === "edit" && usage && (
                        <div className="text-sm text-gray-600">
                          공통 원본명 <strong className="ml-2 font-medium text-gray-800">{dialog.row.name}</strong>
                        </div>
                      )}
                      <div>
                        <Label htmlFor="category-name">
                          {dialog.type === "edit" && usage ? "표시명" : "카테고리명"}
                        </Label>
                        <InputField
                          id="category-name"
                          value={name}
                          maxLength={120}
                          placeholder={dialog.type === "edit" && usage ? dialog.row.name : undefined}
                          disabled={saving || !state?.can_manage}
                          onChange={(e) => {
                            setName(e.target.value);
                            setNameError(null);
                          }}
                          error={!!nameError}
                          hint={nameError ?? undefined}
                        />
                        {dialog.type === "edit" && usage && (
                          <button
                            type="button"
                            className="mt-2 text-xs text-gray-500 underline hover:text-gray-700"
                            disabled={saving}
                            onClick={() => setName("")}
                          >
                            공통 원본명 사용
                          </button>
                        )}
                      </div>
                      {dialog.type === "global" && (
                        <>
                          <div className="border-y border-gray-200 py-4 text-sm leading-6 text-gray-600">
                            <p>
                              이 분류에 직접 연결{" "}
                              <strong className="font-semibold text-gray-900">
                                {dialog.row.assignment_count.toLocaleString()}개
                              </strong>
                            </p>
                            <p className="mt-1">
                              사용 업무:{" "}
                              {state?.usages
                                .filter((u) => dialog.row.usages[u.value]?.enabled)
                                .map((u) => u.label)
                                .join(", ") || "없음"}
                            </p>
                            <p className="mt-2">
                              공통 이름과 전체 사용 상태를 변경합니다. 업무별로 지정한 표시명과 기존 콘텐츠 연결은
                              유지됩니다.
                            </p>
                          </div>
                          {state?.can_status && (
                            <div className="flex items-center justify-between">
                              <Label className="mb-0">전체 사용</Label>
                              <Switch
                                checked={globalActive}
                                onChange={setGlobalActive}
                                disabled={saving}
                                ariaLabel="공통 카테고리 전체 사용"
                              />
                            </div>
                          )}
                          <FormCheckbox
                            label="모든 사용 업무와 하위 분류에 대한 영향을 확인했습니다."
                            checked={confirmed}
                            onChange={setConfirmed}
                            disabled={saving}
                          />
                        </>
                      )}
                    </>
                  )}
                </div>
              )
            )}
            {modalError && (
              <p role="alert" className="mt-4 text-sm text-error-500">
                {modalError}
              </p>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" disabled={saving} onClick={() => setDialog(null)}>
              취소
            </Button>
            <Button
              variant="brand"
              disabled={
                saving ||
                !state ||
                (dialog?.type === "global" && !confirmed) ||
                ((dialog?.type === "edit" || dialog?.type === "global") && !state.can_manage)
              }
              onClick={saveForm}
            >
              {saving
                ? "저장 중..."
                : dialog?.type === "confirm" && dialog.payload.operation === "delete"
                  ? "삭제"
                  : "저장"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </div>
  );
}
