import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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

const TREE = [folder(1, "가", [folder(11, "가입", [], 1)]), folder(2, "나"), folder(3, "다")];

/** jsdom은 dataTransfer를 만들어 주지 않는다. 컴포넌트가 쓰는 만큼만 흉내 낸다. */
function dataTransfer() {
  return { setData: vi.fn(), getData: vi.fn(), effectAllowed: "" };
}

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

/** 폴더 이름 버튼에서 드래그 가능한 줄(부모 div)을 찾는다. */
function rowOf(name: string): HTMLElement {
  const label = screen.getByTitle(new RegExp(`^${name} `));
  const row = label.parentElement;
  if (!row) throw new Error(`"${name}" 줄을 찾지 못했다.`);
  return row;
}

/** 줄 사이 틈. 어느 부모 아래 몇 번째인지로 고른다. */
function slotAt(parentId: number | "root", index: number): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-drop-slot="${parentId}:${index}"]`);
  if (!found) throw new Error(`${parentId}:${index} 틈을 찾지 못했다.`);
  return found;
}

afterEach(cleanup);

describe("폴더 드래그", () => {
  it("대분류 줄 위에 놓으면 그 아래 하위로 들어간다", () => {
    const { onMove } = renderPanel();

    fireEvent.dragStart(rowOf("나"), { dataTransfer: dataTransfer() });
    fireEvent.dragOver(rowOf("가"), { dataTransfer: dataTransfer() });
    fireEvent.drop(rowOf("가"), { dataTransfer: dataTransfer() });

    // '가'에는 이미 '가입'이 있으므로 그다음 자리다.
    expect(onMove).toHaveBeenCalledWith(2, { parentId: 1, position: 1 });
  });

  it("소분류 줄은 아무것도 받지 않는다", () => {
    const { onMove } = renderPanel();

    fireEvent.dragStart(rowOf("나"), { dataTransfer: dataTransfer() });
    fireEvent.drop(rowOf("가입"), { dataTransfer: dataTransfer() });

    expect(onMove).not.toHaveBeenCalled();
  });

  it("제자리에 놓으면 요청하지 않는다", () => {
    const { onMove } = renderPanel();

    // '가'를 자기 자신 위에 놓는다. 트리만 다시 그릴 뿐 바뀌는 게 없다.
    fireEvent.dragStart(rowOf("가"), { dataTransfer: dataTransfer() });
    fireEvent.drop(rowOf("가"), { dataTransfer: dataTransfer() });

    expect(onMove).not.toHaveBeenCalled();
  });

  it("줄 사이 틈에 놓으면 그 자리로 순서가 바뀐다", () => {
    const { onMove } = renderPanel();

    // 맨 뒤 '다'를 맨 앞으로.
    fireEvent.dragStart(rowOf("다"), { dataTransfer: dataTransfer() });
    fireEvent.drop(slotAt("root", 0), { dataTransfer: dataTransfer() });

    expect(onMove).toHaveBeenCalledWith(3, { parentId: null, position: 0 });
  });

  it("아래로 끌어내릴 때 자기 자신을 뺀 자리를 보낸다", () => {
    const { onMove } = renderPanel();

    // [가, 나, 다]에서 '가'를 마지막 틈으로. '가'를 빼고 세면 2번이다.
    fireEvent.dragStart(rowOf("가"), { dataTransfer: dataTransfer() });
    fireEvent.drop(slotAt("root", 3), { dataTransfer: dataTransfer() });

    expect(onMove).toHaveBeenCalledWith(1, { parentId: null, position: 2 });
  });

  it("하위 폴더를 가진 폴더는 다른 대분류 안 틈을 받지 않는다", () => {
    const { onMove } = renderPanel();

    // '가'에는 '가입'이 달려 있다. 소분류가 되면 손자가 3단이 된다.
    fireEvent.dragStart(rowOf("가"), { dataTransfer: dataTransfer() });
    fireEvent.drop(rowOf("나"), { dataTransfer: dataTransfer() });

    expect(onMove).not.toHaveBeenCalled();
  });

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
