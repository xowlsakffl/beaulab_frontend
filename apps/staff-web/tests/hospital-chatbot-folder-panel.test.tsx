import React from "react";
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HospitalChatbotQnaFolderPanel } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaFolderPanel";
import type { HospitalChatbotQnaFolderNode } from "@/lib/hospital-chatbot/qna";

function folder(
  id: number,
  name: string,
  children: HospitalChatbotQnaFolderNode[] = [],
  parentId: number | null = null,
): HospitalChatbotQnaFolderNode {
  return { id, parent_id: parentId, depth: parentId === null ? 1 : 2, name, sort_order: 0, qna_count: 0, children };
}

/**
 * 가(1) ─ 가입(11)
 * 나(2)
 * 다(3)
 */
const TREE = [folder(1, "가", [folder(11, "가입", [], 1)]), folder(2, "나"), folder(3, "다")];

const ROW_HEIGHT = 40;

/** jsdom은 레이아웃이 없다. 줄 높이를 줘야 어느 구역에 놓았는지 계산할 수 있다. */
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ top: 0, left: 0, height: ROW_HEIGHT, width: 240, bottom: ROW_HEIGHT, right: 240, x: 0, y: 0 }) as DOMRect,
  );
});

/** jsdom은 dataTransfer를 만들어 주지 않는다. 컴포넌트가 쓰는 만큼만 흉내 낸다. */
function dataTransfer() {
  return { setData: vi.fn(), getData: vi.fn(), effectAllowed: "" };
}

/** 줄 위 어느 높이에 놓을지. 위/아래 가장자리와 가운데가 서로 다른 자리다. */
const AT_TOP = 2;
const AT_MIDDLE = ROW_HEIGHT / 2;
const AT_BOTTOM = ROW_HEIGHT - 2;

function renderPanel() {
  const onMove = vi.fn();

  render(
    <HospitalChatbotQnaFolderPanel
      tree={TREE}
      selectedId={null}
      busy={false}
      onSelect={vi.fn()}
      onCreate={vi.fn()}
      onRename={vi.fn()}
      onDelete={vi.fn()}
      onMove={onMove}
    />,
  );

  return { onMove };
}

function rowOf(id: number): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-folder-row="${id}"]`);
  if (!found) throw new Error(`폴더 ${id} 줄을 찾지 못했다.`);
  return found;
}

/**
 * jsdom에는 DragEvent가 없어 testing-library가 평범한 Event로 만든다.
 * 그 과정에서 clientY가 사라지므로 직접 얹는다.
 */
function fireDragAt(element: HTMLElement, type: "dragOver" | "drop", clientY: number) {
  const event = createEvent[type](element, { dataTransfer: dataTransfer() });
  Object.defineProperty(event, "clientY", { value: clientY });
  fireEvent(element, event);
}

function dragFrom(id: number) {
  fireEvent.dragStart(rowOf(id), { dataTransfer: dataTransfer() });

  return {
    dropOn(targetId: number, clientY: number) {
      fireDragAt(rowOf(targetId), "dragOver", clientY);
      fireDragAt(rowOf(targetId), "drop", clientY);
    },
    dropAtTail() {
      const tail = document.querySelector<HTMLElement>("[data-drop-tail]");
      if (!tail) throw new Error("맨 끝 자리를 찾지 못했다.");
      fireEvent.drop(tail, { dataTransfer: dataTransfer(), clientY: 0 });
    },
  };
}

afterEach(cleanup);

describe("줄 가장자리로 사이에 끼운다", () => {
  it("대분류 줄 위쪽에 놓으면 그 앞으로 간다", () => {
    const { onMove } = renderPanel();

    // 맨 뒤 '다'를 '가' 줄 위쪽 가장자리에 놓는다.
    dragFrom(3).dropOn(1, AT_TOP);

    expect(onMove).toHaveBeenCalledWith(3, { parentId: null, position: 0 });
  });

  it("하위가 없는 대분류 줄 아래쪽에 놓으면 그 뒤로 간다", () => {
    const { onMove } = renderPanel();

    // '가'를 '나' 줄 아래쪽에. '가'를 빼고 세면 '나'가 0번이므로 그 뒤는 1번.
    dragFrom(1).dropOn(2, AT_BOTTOM);

    expect(onMove).toHaveBeenCalledWith(1, { parentId: null, position: 1 });
  });

  it("소분류 줄은 가운데가 없다. 위아래 절반이 앞뒤로 갈린다", () => {
    const { onMove } = renderPanel();

    dragFrom(2).dropOn(11, AT_TOP);
    expect(onMove).toHaveBeenCalledWith(2, { parentId: 1, position: 0 });

    onMove.mockClear();
    dragFrom(2).dropOn(11, AT_BOTTOM);
    expect(onMove).toHaveBeenCalledWith(2, { parentId: 1, position: 1 });
  });

  it("하위가 있는 대분류의 아래쪽은 첫 하위 자리다", () => {
    const { onMove } = renderPanel();

    // '가' 바로 아래 줄은 그 하위인 '가입'이다. 대분류 다음 자리로 보내면
    // 손이 가리킨 곳과 결과가 어긋난다.
    dragFrom(2).dropOn(1, AT_BOTTOM);

    expect(onMove).toHaveBeenCalledWith(2, { parentId: 1, position: 0 });
  });

  it("맨 끝 자리로 목록 끝에 보낸다", () => {
    const { onMove } = renderPanel();

    dragFrom(1).dropAtTail();

    // [가, 나, 다]에서 '가'를 빼면 끝은 2번이다.
    expect(onMove).toHaveBeenCalledWith(1, { parentId: null, position: 2 });
  });
});

describe("대분류 가운데로 하위에 넣는다", () => {
  it("대분류 줄 가운데에 놓으면 그 아래 하위로 들어간다", () => {
    const { onMove } = renderPanel();

    dragFrom(2).dropOn(1, AT_MIDDLE);

    // '가'에는 이미 '가입'이 있으므로 그다음 자리다.
    expect(onMove).toHaveBeenCalledWith(2, { parentId: 1, position: 1 });
  });

  it("제자리에 놓으면 요청하지 않는다", () => {
    const { onMove } = renderPanel();

    dragFrom(1).dropOn(1, AT_MIDDLE);

    expect(onMove).not.toHaveBeenCalled();
  });

  it("하위 폴더를 가진 폴더는 다른 대분류 안으로 못 들어간다", () => {
    const { onMove } = renderPanel();

    // '가'에는 '가입'이 달려 있다. 소분류가 되면 손자가 3단이 된다.
    dragFrom(1).dropOn(2, AT_MIDDLE);

    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("키보드", () => {
  it("Alt+화살표로도 옮긴다", () => {
    const { onMove } = renderPanel();

    fireEvent.keyDown(screen.getByTitle(/^나 /), { key: "ArrowUp", altKey: true });
    expect(onMove).toHaveBeenCalledWith(2, { parentId: null, position: 0 });

    // Alt 없이 누르면 이동이 아니다. 목록 안에서 화살표를 쓰는 다른 조작을 가로채면 안 된다.
    onMove.mockClear();
    fireEvent.keyDown(screen.getByTitle(/^나 /), { key: "ArrowUp" });
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("끌 수 있다는 표시", () => {
  it("줄마다 손잡이를 둔다", () => {
    renderPanel();

    // 대분류 2개 + 소분류 1개... 트리의 모든 줄에 하나씩.
    expect(document.querySelectorAll("[data-folder-row] svg")).toHaveLength(4);
  });
});
