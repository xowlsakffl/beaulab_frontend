import React from "react";
import { Button } from "@beaulab/ui-admin";

import {
  resolveFolderDropInto,
  resolveFolderMove,
  resolveFolderKeyboardMove,
  type HospitalChatbotFolderDropSlot,
  type HospitalChatbotFolderMove,
} from "@/lib/hospital-chatbot/folder-drag";
import {
  folderTotalCount,
  type HospitalChatbotQnaFolderNode,
} from "@/lib/hospital-chatbot/qna";

type HospitalChatbotQnaFolderPanelProps = {
  tree: HospitalChatbotQnaFolderNode[];
  selectedId: number | null;
  busy: boolean;
  onSelect: (folderId: number | null) => void;
  onCreate: (parentId: number | null) => void;
  onRename: (folder: HospitalChatbotQnaFolderNode) => void;
  onDelete: (folder: HospitalChatbotQnaFolderNode) => void;
  onMove: (folderId: number, move: HospitalChatbotFolderMove) => void;
};

/** 놓을 자리에 어떤 표시를 낼지. 줄 위에 놓는 것과 틈에 놓는 것이 다르다. */
type DropTarget = { kind: "slot"; slot: HospitalChatbotFolderDropSlot } | { kind: "into"; parentId: number };

function sameTarget(a: DropTarget | null, b: DropTarget): boolean {
  if (a === null || a.kind !== b.kind) return false;
  if (a.kind === "into" && b.kind === "into") return a.parentId === b.parentId;
  if (a.kind === "slot" && b.kind === "slot") return a.slot.parentId === b.slot.parentId && a.slot.index === b.slot.index;
  return false;
}

/** 2단 폴더 트리. 대분류를 고르면 그 아래 소분류가 함께 보인다. */
export function HospitalChatbotQnaFolderPanel({
  tree,
  selectedId,
  busy,
  onSelect,
  onCreate,
  onRename,
  onDelete,
  onMove,
}: HospitalChatbotQnaFolderPanelProps) {
  const total = React.useMemo(() => tree.reduce((sum, folder) => sum + folderTotalCount(folder), 0), [tree]);

  const [dragId, setDragId] = React.useState<number | null>(null);
  const [target, setTarget] = React.useState<DropTarget | null>(null);

  const endDrag = React.useCallback(() => {
    setDragId(null);
    setTarget(null);
  }, []);

  /** 놓을 수 있는 자리인지와 무엇을 보낼지를 한 번에 판단한다. 따로 계산하면 표시와 동작이 어긋난다. */
  const moveFor = React.useCallback(
    (next: DropTarget): HospitalChatbotFolderMove | null => {
      if (dragId === null) return null;
      return next.kind === "into"
        ? resolveFolderDropInto(tree, dragId, next.parentId)
        : resolveFolderMove(tree, dragId, next.slot);
    },
    [dragId, tree],
  );

  const hoverTarget = React.useCallback(
    (event: React.DragEvent, next: DropTarget) => {
      if (moveFor(next) === null) return;
      // preventDefault를 해야 브라우저가 이 자리를 놓을 수 있는 곳으로 친다.
      event.preventDefault();
      event.stopPropagation();
      setTarget((current) => (sameTarget(current, next) ? current : next));
    },
    [moveFor],
  );

  const drop = React.useCallback(
    (event: React.DragEvent, next: DropTarget) => {
      const move = moveFor(next);
      const id = dragId;
      endDrag();
      if (move === null || id === null) return;
      event.preventDefault();
      event.stopPropagation();
      onMove(id, move);
    },
    [dragId, endDrag, moveFor, onMove],
  );

  /** 마우스 없이도 순서를 바꿀 수 있어야 한다. 드래그와 같은 규칙을 쓴다. */
  const keyboardMove = React.useCallback(
    (event: React.KeyboardEvent, folderId: number) => {
      if (!event.altKey || busy) return;

      const direction = (
        {
          ArrowUp: "up",
          ArrowDown: "down",
          ArrowLeft: "left",
          ArrowRight: "right",
        } as const
      )[event.key];
      if (!direction) return;

      event.preventDefault();
      const move = resolveFolderKeyboardMove(tree, folderId, direction);
      if (move !== null) onMove(folderId, move);
    },
    [busy, onMove, tree],
  );

  const slot = (parentId: number | null, index: number) => {
    const next: DropTarget = { kind: "slot", slot: { parentId, index } };
    const active = sameTarget(target, next);

    return (
      <div
        key={`slot-${parentId ?? "root"}-${index}`}
        data-drop-slot={`${parentId ?? "root"}:${index}`}
        className={`${parentId === null ? "" : "ml-4"} -my-px h-0.5 rounded-full transition-colors ${
          active ? "bg-brand-500" : "bg-transparent"
        }`}
        // 2px 줄은 겨냥하기 어렵다. 보이는 굵기는 그대로 두고 판정만 위아래로 넓힌다.
        style={{ padding: "3px 0", backgroundClip: "content-box" }}
        onDragOver={(event) => hoverTarget(event, next)}
        onDrop={(event) => drop(event, next)}
      />
    );
  };

  const row = (folder: HospitalChatbotQnaFolderNode, child: boolean) => {
    const into: DropTarget = { kind: "into", parentId: folder.id };
    const acceptsInto = !child && sameTarget(target, into);

    return (
      <div
        key={folder.id}
        draggable={!busy}
        onDragStart={(event) => {
          setDragId(folder.id);
          event.dataTransfer.effectAllowed = "move";
          // Firefox는 데이터가 없으면 드래그를 시작하지 않는다.
          event.dataTransfer.setData("text/plain", String(folder.id));
        }}
        onDragEnd={endDrag}
        onDragOver={child ? undefined : (event) => hoverTarget(event, into)}
        onDrop={child ? undefined : (event) => drop(event, into)}
        className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm ${child ? "ml-4" : ""} ${
          dragId === folder.id ? "opacity-40" : ""
        } ${
          acceptsInto
            ? "bg-brand-50 ring-2 ring-inset ring-brand-400"
            : folder.id === selectedId
              ? "bg-brand-50 text-brand-700"
              : "hover:bg-gray-50"
        }`}
      >
        <button
          type="button"
          className="min-w-0 flex-1 cursor-grab truncate text-left active:cursor-grabbing"
          onClick={() => onSelect(folder.id)}
          onKeyDown={(event) => keyboardMove(event, folder.id)}
          title={`${folder.name} (Alt+화살표로 이동)`}
        >
          {folder.name}
          <span className="ml-1.5 text-theme-xs text-gray-400">{folder.qna_count}</span>
        </button>

        {/* 아이콘만 두면 무슨 동작인지 알기 어렵다. 폭이 좁으니 글자를 짧게 쓴다. */}
        {!child ? (
          <button
            type="button"
            disabled={busy}
            className="hidden text-theme-xs text-gray-500 hover:text-brand-600 group-hover:block"
            onClick={() => onCreate(folder.id)}
          >
            하위추가
          </button>
        ) : null}
        <button
          type="button"
          disabled={busy}
          className="hidden text-theme-xs text-gray-500 hover:text-brand-600 group-hover:block"
          onClick={() => onRename(folder)}
        >
          이름
        </button>
        <button
          type="button"
          disabled={busy}
          className="hidden text-theme-xs text-gray-500 hover:text-error-600 group-hover:block"
          onClick={() => onDelete(folder)}
        >
          삭제
        </button>
      </div>
    );
  };

  return (
    <aside className="flex w-[260px] flex-none flex-col gap-2 rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-800">폴더</h3>
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => onCreate(null)}>
          대분류 추가
        </Button>
      </div>

      <button
        type="button"
        className={`rounded-lg px-2 py-1.5 text-left text-sm ${
          selectedId === null ? "bg-brand-50 text-brand-700" : "hover:bg-gray-50"
        }`}
        onClick={() => onSelect(null)}
      >
        전체
        <span className="ml-1.5 text-theme-xs text-gray-400">{total}</span>
      </button>

      {tree.length === 0 ? (
        <p className="px-2 py-6 text-center text-theme-xs text-gray-400">
          폴더가 없습니다. 대분류부터 만들어 주세요.
        </p>
      ) : (
        <div className="flex flex-col" onDragEnd={endDrag} onDragLeave={() => setTarget(null)}>
          {tree.map((parent, parentIndex) => (
            <React.Fragment key={parent.id}>
              {slot(null, parentIndex)}
              {row(parent, false)}
              {parent.children.map((child, childIndex) => (
                <React.Fragment key={child.id}>
                  {slot(parent.id, childIndex)}
                  {row(child, true)}
                </React.Fragment>
              ))}
              {slot(parent.id, parent.children.length)}
            </React.Fragment>
          ))}
          {slot(null, tree.length)}
        </div>
      )}

      <p className="mt-1 px-2 text-theme-xs leading-relaxed text-gray-400">
        끌어서 순서를 바꾸고, 대분류 위에 놓으면 그 아래로 들어갑니다. Alt+화살표로도 옮길 수 있습니다. 폴더는 2단까지
        만들 수 있고, 하위 폴더나 Q&amp;A가 남아 있으면 삭제되지 않습니다.
      </p>
    </aside>
  );
}
