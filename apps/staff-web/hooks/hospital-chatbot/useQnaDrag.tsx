import React from "react";
import { GripVertical } from "@beaulab/ui-admin";
import type { HospitalChatbotQnaRow, HospitalChatbotQnaTreeItem } from "@/lib/hospital-chatbot/qna";
import { keyboardQnaMove, resolveQnaMove, type QnaDropEdge, type QnaMove } from "@/lib/hospital-chatbot/qna-drag";

export function useQnaDrag(
  items: HospitalChatbotQnaTreeItem[],
  disabled: boolean,
  onMove: (id: number, move: QnaMove) => void,
) {
  const dragging = React.useRef<number | null>(null);
  const [target, setTarget] = React.useState<{ id: number; edge: QnaDropEdge } | null>(null);
  const clear = () => {
    dragging.current = null;
    setTarget(null);
  };
  const getDrop = (row: HospitalChatbotQnaRow, event: React.DragEvent<HTMLTableRowElement>) => {
    if (disabled || dragging.current === null) return null;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientY - rect.top) / rect.height;
    const edge: QnaDropEdge = ratio < 0.3 ? "before" : ratio > 0.7 ? "after" : "into";
    const move = resolveQnaMove(items, dragging.current, row.id, edge);
    return move ? { move, edge } : null;
  };
  return {
    renderHandle: (row: HospitalChatbotQnaRow) => (
      <button
        type="button"
        draggable={!disabled}
        disabled={disabled}
        aria-label={`${row.question} 이동`}
        title={
          disabled
            ? "검색·노출 상태 필터와 정렬을 초기화한 뒤 이동할 수 있습니다."
            : "끌어서 이동 · Alt+방향키로 순서 및 상위 항목 변경"
        }
        className="flex size-8 cursor-grab items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:ring-2 focus-visible:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-30"
        onClick={(event) => event.stopPropagation()}
        onDragStart={(event) => {
          dragging.current = row.id;
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", String(row.id));
        }}
        onDragEnd={clear}
        onKeyDown={(event) => {
          if (!event.altKey || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          event.stopPropagation();
          const move = keyboardQnaMove(items, row.id, event.key);
          if (move) onMove(row.id, move);
        }}
      >
        <GripVertical className="size-4" />
      </button>
    ),
    getRowProps: (row: HospitalChatbotQnaRow) => ({
      onDragOver: (event: React.DragEvent<HTMLTableRowElement>) => {
        const drop = getDrop(row, event);
        if (!drop) {
          setTarget(null);
          return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setTarget((current) =>
          current?.id === row.id && current.edge === drop.edge ? current : { id: row.id, edge: drop.edge },
        );
      },
      onDrop: (event: React.DragEvent<HTMLTableRowElement>) => {
        event.preventDefault();
        const drop = getDrop(row, event);
        const id = dragging.current;
        clear();
        if (drop && id !== null) onMove(id, drop.move);
      },
    }),
    getRowClassName: (row: HospitalChatbotQnaRow) =>
      target?.id !== row.id
        ? ""
        : target.edge === "into"
          ? "!bg-brand-50 outline outline-1 -outline-offset-1 outline-brand-400"
          : target.edge === "before"
            ? "shadow-[inset_0_2px_0_var(--color-brand-400)]"
            : "shadow-[inset_0_-2px_0_var(--color-brand-400)]",
  };
}
