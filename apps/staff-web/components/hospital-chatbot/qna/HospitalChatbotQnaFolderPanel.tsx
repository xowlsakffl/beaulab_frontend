import React from "react";
import { Button } from "@beaulab/ui-admin";

import {
  folderDropZone,
  resolveFolderDropInto,
  resolveFolderKeyboardMove,
  resolveFolderMove,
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

/**
 * 놓을 자리와 그것을 어디에 그릴지.
 *
 * 사이에 끼우는 자리는 눈에 보이는 줄이 따로 없다. 어느 줄의 어느 쪽 가장자리에
 * 선을 그을지를 함께 들고 다녀야 판정과 표시가 같은 곳을 가리킨다.
 */
type DropTarget =
  | { kind: "into"; parentId: number }
  | {
      kind: "slot";
      slot: HospitalChatbotFolderDropSlot;
      edge: { rowId: number; side: "top" | "bottom" } | null;
    };

function sameTarget(a: DropTarget | null, b: DropTarget): boolean {
  if (a === null || a.kind !== b.kind) return false;
  if (a.kind === "into" && b.kind === "into") return a.parentId === b.parentId;
  if (a.kind === "slot" && b.kind === "slot") {
    return a.slot.parentId === b.slot.parentId && a.slot.index === b.slot.index;
  }
  return false;
}

function edgeOf(target: DropTarget | null, rowId: number, side: "top" | "bottom"): boolean {
  return target?.kind === "slot" && target.edge?.rowId === rowId && target.edge.side === side;
}

/** 끌 수 있다는 걸 알려 주는 손잡이. 점 여섯 개는 어디서나 같은 뜻으로 읽힌다. */
function GripIcon() {
  return (
    <svg viewBox="0 0 10 16" aria-hidden="true" className="h-4 w-2.5 flex-none fill-current">
      <circle cx="2.5" cy="3" r="1.3" />
      <circle cx="7.5" cy="3" r="1.3" />
      <circle cx="2.5" cy="8" r="1.3" />
      <circle cx="7.5" cy="8" r="1.3" />
      <circle cx="2.5" cy="13" r="1.3" />
      <circle cx="7.5" cy="13" r="1.3" />
    </svg>
  );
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

  /** 놓을 수 있는지와 무엇을 보낼지를 한 번에 판단한다. 따로 계산하면 표시와 동작이 어긋난다. */
  const moveFor = React.useCallback(
    (next: DropTarget): HospitalChatbotFolderMove | null => {
      if (dragId === null) return null;
      return next.kind === "into"
        ? resolveFolderDropInto(tree, dragId, next.parentId)
        : resolveFolderMove(tree, dragId, next.slot);
    },
    [dragId, tree],
  );

  /**
   * 줄 위에서 포인터가 놓인 높이로 자리를 정한다.
   *
   * 대분류는 위 30% 앞에, 아래 30% 뒤에, 가운데는 그 폴더 안으로.
   * 하위가 있는 대분류의 "뒤"는 화면상 첫 하위 자리다. 그 아래 줄들이 하위이므로
   * 대분류 다음 자리로 보내면 손이 가리킨 곳과 결과가 어긋난다.
   */
  const targetForRow = React.useCallback(
    (
      event: React.DragEvent,
      folder: HospitalChatbotQnaFolderNode,
      rootIndex: number,
      parent: HospitalChatbotQnaFolderNode | null,
      childIndex: number,
    ): DropTarget => {
      const rect = event.currentTarget.getBoundingClientRect();
      const zone = folderDropZone(event.clientY - rect.top, rect.height, parent === null);

      if (parent !== null) {
        return {
          kind: "slot",
          slot: { parentId: parent.id, index: zone === "before" ? childIndex : childIndex + 1 },
          edge: { rowId: folder.id, side: zone === "before" ? "top" : "bottom" },
        };
      }

      if (zone === "into") return { kind: "into", parentId: folder.id };

      if (zone === "before") {
        return { kind: "slot", slot: { parentId: null, index: rootIndex }, edge: { rowId: folder.id, side: "top" } };
      }

      return folder.children.length > 0
        ? {
            kind: "slot",
            slot: { parentId: folder.id, index: 0 },
            edge: { rowId: folder.id, side: "bottom" },
          }
        : {
            kind: "slot",
            slot: { parentId: null, index: rootIndex + 1 },
            edge: { rowId: folder.id, side: "bottom" },
          };
    },
    [],
  );

  const hoverTarget = React.useCallback(
    (event: React.DragEvent, next: DropTarget) => {
      if (moveFor(next) === null) {
        setTarget(null);
        return;
      }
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

  const row = (
    folder: HospitalChatbotQnaFolderNode,
    rootIndex: number,
    parent: HospitalChatbotQnaFolderNode | null,
    childIndex: number,
  ) => {
    const child = parent !== null;
    const acceptsInto = !child && sameTarget(target, { kind: "into", parentId: folder.id });

    return (
      <div
        key={folder.id}
        data-folder-row={folder.id}
        draggable={!busy}
        onDragStart={(event) => {
          setDragId(folder.id);
          event.dataTransfer.effectAllowed = "move";
          // Firefox는 데이터가 없으면 드래그를 시작하지 않는다.
          event.dataTransfer.setData("text/plain", String(folder.id));
        }}
        onDragEnd={endDrag}
        onDragOver={(event) => hoverTarget(event, targetForRow(event, folder, rootIndex, parent, childIndex))}
        onDrop={(event) => drop(event, targetForRow(event, folder, rootIndex, parent, childIndex))}
        className={`group relative flex items-center gap-1 rounded-lg py-1.5 pl-1 pr-2 text-sm ${
          child ? "ml-4" : ""
        } ${dragId === folder.id ? "opacity-40" : ""} ${
          acceptsInto
            ? "bg-brand-50 ring-2 ring-inset ring-brand-400"
            : folder.id === selectedId
              ? "bg-brand-50 text-brand-700"
              : "hover:bg-gray-50"
        }`}
      >
        {/* 사이에 끼울 자리는 그릴 줄이 따로 없다. 가리킨 줄의 가장자리에 선을 긋는다. */}
        {edgeOf(target, folder.id, "top") ? (
          <span className="pointer-events-none absolute inset-x-1 -top-px h-0.5 rounded-full bg-brand-500" />
        ) : null}
        {edgeOf(target, folder.id, "bottom") ? (
          <span className="pointer-events-none absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-brand-500" />
        ) : null}

        <span
          aria-hidden="true"
          className="cursor-grab text-gray-300 group-hover:text-gray-400 active:cursor-grabbing"
        >
          <GripIcon />
        </span>

        <button
          type="button"
          className="min-w-0 flex-1 truncate text-left"
          onClick={() => onSelect(folder.id)}
          onKeyDown={(event) => keyboardMove(event, folder.id)}
          title={`${folder.name} (끌어서 옮기기, Alt+화살표)`}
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

  // 맨 끝으로 보내는 자리. 마지막 대분류에 하위가 달려 있으면 그 줄의 "뒤"는
  // 첫 하위 자리라서, 목록 끝으로 갈 길이 따로 있어야 한다.
  const tailTarget: DropTarget = {
    kind: "slot",
    slot: { parentId: null, index: tree.length },
    edge: null,
  };
  const tailActive = sameTarget(target, tailTarget);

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
        <div
          className="flex flex-col"
          onDragEnd={endDrag}
          onDragLeave={(event) => {
            // dragleave는 줄 사이를 지날 때마다 올라온다. 목록 밖으로 나갔을 때만 지운다.
            const next = event.relatedTarget;
            if (next instanceof Node && event.currentTarget.contains(next)) return;
            setTarget(null);
          }}
        >
          {tree.map((parent, rootIndex) => (
            <React.Fragment key={parent.id}>
              {row(parent, rootIndex, null, 0)}
              {parent.children.map((child, childIndex) => row(child, rootIndex, parent, childIndex))}
            </React.Fragment>
          ))}

          <div
            data-drop-tail=""
            className="relative h-5"
            onDragOver={(event) => hoverTarget(event, tailTarget)}
            onDrop={(event) => drop(event, tailTarget)}
          >
            {tailActive ? (
              <span className="pointer-events-none absolute inset-x-1 top-1 h-0.5 rounded-full bg-brand-500" />
            ) : null}
          </div>
        </div>
      )}

      <p className="px-2 text-theme-xs leading-relaxed text-gray-400">
        손잡이를 끌어 옮깁니다. 줄의 위아래 가장자리에 놓으면 그 사이로, 대분류 가운데에 놓으면 그 아래 하위로
        들어갑니다. Alt+화살표로도 됩니다. 폴더는 2단까지이고, 하위 폴더나 Q&amp;A가 남아 있으면 삭제되지 않습니다.
      </p>
    </aside>
  );
}
