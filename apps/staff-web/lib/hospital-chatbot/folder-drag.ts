import type { HospitalChatbotQnaFolderNode } from "@/lib/hospital-chatbot/qna";

/**
 * 폴더를 놓을 수 있는 자리.
 *
 * 트리는 대분류와 소분류가 한 줄씩 섞여 그려지므로, 화면의 몇 번째 줄인지로는
 * 서버가 받을 자리를 알 수 없다. 어느 부모 아래 몇 번째인지를 자리마다 들고 간다.
 */
export type HospitalChatbotFolderDropSlot = {
  parentId: number | null;
  /** 지금 화면에 보이는 형제 목록 기준 0-based 자리. 끝에 놓으면 형제 수와 같다. */
  index: number;
};

export type HospitalChatbotFolderMove = {
  parentId: number | null;
  position: number;
};

type Located = {
  node: HospitalChatbotQnaFolderNode;
  parentId: number | null;
  index: number;
};

function locate(tree: HospitalChatbotQnaFolderNode[], folderId: number): Located | null {
  const topIndex = tree.findIndex((folder) => folder.id === folderId);
  if (topIndex >= 0) return { node: tree[topIndex], parentId: null, index: topIndex };

  for (const parent of tree) {
    const childIndex = parent.children.findIndex((child) => child.id === folderId);
    if (childIndex >= 0) return { node: parent.children[childIndex], parentId: parent.id, index: childIndex };
  }

  return null;
}

function siblingsOf(tree: HospitalChatbotQnaFolderNode[], parentId: number | null): HospitalChatbotQnaFolderNode[] {
  if (parentId === null) return tree;
  return tree.find((folder) => folder.id === parentId)?.children ?? [];
}

/**
 * 드롭 결과를 서버가 받는 모양으로 바꾼다.
 *
 * 옮길 필요가 없거나 옮길 수 없는 자리면 null을 준다. 호출부는 이 값 하나로
 * "이 자리에 놓아도 되는지"와 "무엇을 보낼지"를 같이 판단한다. 둘을 따로 계산하면
 * 강조 표시와 실제 동작이 어긋난다.
 *
 * 서버의 position은 **자기 자신을 뺀** 형제 목록 기준이다. 같은 부모 안에서 아래로
 * 끌어내릴 때 화면의 자리보다 하나 앞이 되는 이유다.
 */
export function resolveFolderMove(
  tree: HospitalChatbotQnaFolderNode[],
  dragId: number,
  slot: HospitalChatbotFolderDropSlot,
): HospitalChatbotFolderMove | null {
  const dragged = locate(tree, dragId);
  if (dragged === null) return null;

  // 자기 자신 안으로는 못 들어간다.
  if (slot.parentId === dragId) return null;

  // 하위 폴더를 데리고 소분류가 되면 손자가 3단이 된다. 서버도 같은 이유로 막는다.
  if (slot.parentId !== null && dragged.node.children.length > 0) return null;

  const sameParent = dragged.parentId === slot.parentId;
  const position = sameParent && dragged.index < slot.index ? slot.index - 1 : slot.index;

  // 제자리에 놓았다. 요청을 보내 봐야 트리만 다시 그린다.
  if (sameParent && position === dragged.index) return null;

  const siblingCount = siblingsOf(tree, slot.parentId).length - (sameParent ? 1 : 0);

  return { parentId: slot.parentId, position: Math.max(0, Math.min(position, siblingCount)) };
}

/** 폴더 줄 위에 그대로 떨어뜨렸을 때. 그 폴더의 마지막 자리로 들어간다. */
export function resolveFolderDropInto(
  tree: HospitalChatbotQnaFolderNode[],
  dragId: number,
  parentId: number,
): HospitalChatbotFolderMove | null {
  const parent = tree.find((folder) => folder.id === parentId);
  if (!parent) return null;

  return resolveFolderMove(tree, dragId, { parentId, index: parent.children.length });
}

/**
 * 키보드로 한 칸 옮긴다.
 *
 * 드래그만 두면 마우스 없이는 순서를 바꿀 수 없다. 화살표에 같은 규칙을 얹어
 * 계산을 한 군데로 모은다.
 *
 * - up/down: 같은 부모 안에서 한 칸
 * - right: 바로 위 형제의 하위로 들어간다
 * - left: 대분류로 빠져나온다. 원래 있던 부모 바로 다음 자리에 선다
 */
export function resolveFolderKeyboardMove(
  tree: HospitalChatbotQnaFolderNode[],
  folderId: number,
  direction: "up" | "down" | "left" | "right",
): HospitalChatbotFolderMove | null {
  const located = locate(tree, folderId);
  if (located === null) return null;

  const { parentId, index } = located;

  if (direction === "up" || direction === "down") {
    const next = direction === "up" ? index - 1 : index + 1;
    if (next < 0 || next >= siblingsOf(tree, parentId).length) return null;
    return { parentId, position: next };
  }

  if (direction === "right") {
    // 바로 위 형제가 받아 준다. 첫 번째 줄은 위가 없다.
    const previous = siblingsOf(tree, parentId)[index - 1];
    if (!previous || parentId !== null) return null;
    return resolveFolderDropInto(tree, folderId, previous.id);
  }

  if (parentId === null) return null;

  const parentIndex = tree.findIndex((folder) => folder.id === parentId);
  return { parentId: null, position: parentIndex + 1 };
}

export type HospitalChatbotFolderDropZone = "before" | "into" | "after";

/**
 * 줄 위 어디에 놓았는지 가른다.
 *
 * 줄 전체를 "안으로 넣기"로 두면 사이에 끼울 방법이 사실상 없다. 줄 사이에 얇은
 * 틈을 두는 방법도 써 봤지만 2px를 겨냥하게 만드는 꼴이라 마찬가지였다.
 * 위아래 가장자리를 사이 넣기로 내주고 가운데만 안으로 넣는다.
 *
 * 소분류는 더 깊어질 수 없으므로 가운데가 없다. 위아래 절반씩 나눠 쓴다.
 */
export function folderDropZone(offsetY: number, height: number, allowInto: boolean): HospitalChatbotFolderDropZone {
  if (height <= 0) return allowInto ? "into" : "before";

  const ratio = Math.min(1, Math.max(0, offsetY / height));

  if (!allowInto) return ratio < 0.5 ? "before" : "after";

  if (ratio < 0.3) return "before";
  if (ratio > 0.7) return "after";
  return "into";
}
