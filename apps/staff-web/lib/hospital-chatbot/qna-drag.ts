import type { HospitalChatbotQnaTreeItem } from "./qna";

export type QnaMove = { parent_id: number | null; position: number };
export type QnaDropEdge = "before" | "into" | "after";

export function resolveQnaMove(
  items: HospitalChatbotQnaTreeItem[],
  id: number,
  targetId: number,
  edge: QnaDropEdge,
): QnaMove | null {
  const node = items.find((item) => item.id === id);
  const target = items.find((item) => item.id === targetId);
  if (!node || !target || id === targetId || target.ancestor_ids?.includes(id)) return null;
  const parentId = edge === "into" ? target.id : (target.parent_id ?? null);
  const parent = items.find((item) => item.id === parentId);
  const depth = parent ? (parent.depth ?? 1) + 1 : 1;
  const maxDepth = Math.max(
    node.depth ?? 1,
    ...items.filter((item) => item.ancestor_ids?.includes(id)).map((item) => item.depth ?? 1),
  );
  if (maxDepth + depth - (node.depth ?? 1) > 3) return null;
  const siblings = items.filter((item) => (item.parent_id ?? null) === parentId && item.id !== id);
  const position =
    edge === "into" ? siblings.length : siblings.findIndex((item) => item.id === targetId) + (edge === "after" ? 1 : 0);
  const oldPosition = items
    .filter((item) => (item.parent_id ?? null) === (node.parent_id ?? null))
    .findIndex((item) => item.id === id);
  if (parentId === (node.parent_id ?? null) && oldPosition === position) return null;
  return { parent_id: parentId, position };
}

export function keyboardQnaMove(items: HospitalChatbotQnaTreeItem[], id: number, key: string): QnaMove | null {
  const node = items.find((item) => item.id === id);
  if (!node) return null;
  const siblings = items.filter((item) => (item.parent_id ?? null) === (node.parent_id ?? null));
  const index = siblings.findIndex((item) => item.id === id);
  if (key === "ArrowLeft" && node.parent_id != null) return resolveQnaMove(items, id, node.parent_id, "after");
  const target = key === "ArrowDown" ? siblings[index + 1] : siblings[index - 1];
  if (!target) return null;
  return resolveQnaMove(items, id, target.id, key === "ArrowRight" ? "into" : key === "ArrowDown" ? "after" : "before");
}
